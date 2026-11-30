const { handleError, readJson, requireAdmin, requireMethod, sendJson } = require("./_lib/http");
const { insert, rpc, select, update } = require("./_lib/supabase");
const { sendAdminNotification, sendGuestNotification } = require("./_lib/email");

const allowedLanguages = new Set(["en", "sq", "mk"]);
const allowedStatuses = new Set(["PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"]);

function cleanText(value, length = 500) {
  return String(value || "").trim().slice(0, length);
}

function normalizeBooking(input) {
  const firstName = cleanText(input.first_name, 80);
  const lastName = cleanText(input.last_name, 80);
  const email = cleanText(input.email, 140).toLowerCase();
  const phone = cleanText(input.phone, 60);
  const checkIn = cleanText(input.check_in, 10);
  const checkOut = cleanText(input.check_out, 10);
  const totalGuests = Number.parseInt(input.guests, 10);

  if (!firstName || !lastName || !/^\S+@\S+\.\S+$/.test(email) || !phone) {
    const error = new Error("Name, email, and phone are required.");
    error.statusCode = 400;
    throw error;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut) || checkOut <= checkIn) {
    const error = new Error("Please choose valid check-in and check-out dates.");
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(totalGuests) || totalGuests < 1 || totalGuests > 6) {
    const error = new Error("Villa Lavanda accepts up to 6 guests.");
    error.statusCode = 400;
    throw error;
  }

  return {
    first_name: firstName,
    last_name: lastName,
    guest_email: email,
    guest_phone: phone,
    check_in: checkIn,
    check_out: checkOut,
    total_guests: totalGuests,
    guest_language: allowedLanguages.has(input.language) ? input.language : "en",
    guest_notes: cleanText(input.notes, 1200),
    booking_type: cleanText(input.booking_type, 40) || "OVERNIGHT"
  };
}

function action(request) {
  return String(request.query?.action || "request").toLowerCase();
}

async function getBooking(id) {
  const rows = await select("bookings", `id=eq.${encodeURIComponent(id)}&select=*`);
  if (!rows?.[0]) {
    const error = new Error("Booking not found.");
    error.statusCode = 404;
    throw error;
  }
  return rows[0];
}

async function handler(request, response) {
  const operation = action(request);

  try {
    if (operation === "request") {
      if (!requireMethod(request, response, ["POST", "OPTIONS"])) return;
      const booking = normalizeBooking(await readJson(request));
      const created = await rpc("create_booking_request", {
        p_first_name: booking.first_name,
        p_last_name: booking.last_name,
        p_guest_email: booking.guest_email,
        p_guest_phone: booking.guest_phone,
        p_check_in: booking.check_in,
        p_check_out: booking.check_out,
        p_total_guests: booking.total_guests,
        p_guest_language: booking.guest_language,
        p_guest_notes: booking.guest_notes,
        p_booking_type: booking.booking_type
      });
      const record = Array.isArray(created) ? created[0] : created;

      await Promise.allSettled([
        sendGuestNotification("requestReceived", record),
        sendAdminNotification("New Villa Lavanda booking request", [
          { label: "Guest", value: `${record.first_name} ${record.last_name}` },
          { label: "Dates", value: `${record.check_in} to ${record.check_out}` },
          { label: "Guests", value: record.total_guests },
          { label: "Reference", value: record.booking_reference }
        ])
      ]);

      sendJson(response, 201, {
        booking_reference: record.booking_reference,
        status: record.status,
        total_cents: record.total_cents,
        currency: record.currency
      });
      return;
    }

    if (operation === "contact") {
      if (!requireMethod(request, response, ["POST", "OPTIONS"])) return;
      const payload = await readJson(request);
      const name = cleanText(payload.name, 120);
      const email = cleanText(payload.email, 140).toLowerCase();
      const message = cleanText(payload.message, 1500);
      if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) {
        const error = new Error("Name, email, and message are required.");
        error.statusCode = 400;
        throw error;
      }

      await insert("contact_messages", {
        name,
        email,
        phone: cleanText(payload.phone, 60),
        message,
        language: allowedLanguages.has(payload.language) ? payload.language : "en"
      });
      await Promise.allSettled([
        sendAdminNotification("New Villa Lavanda contact message", [
          { label: "Name", value: name },
          { label: "Email", value: email },
          { label: "Message", value: message }
        ]),
        sendGuestNotification("contact", { guest_email: email, guest_language: payload.language })
      ]);
      sendJson(response, 201, { status: "RECEIVED" });
      return;
    }

    if (operation === "status") {
      if (!requireMethod(request, response, ["PATCH", "OPTIONS"])) return;
      if (!requireAdmin(request, response)) return;
      const payload = await readJson(request);
      const status = cleanText(payload.status, 30).toUpperCase();
      if (!allowedStatuses.has(status)) {
        const error = new Error("Invalid booking status.");
        error.statusCode = 400;
        throw error;
      }
      const booking = await getBooking(payload.booking_id);
      const updated = await update("bookings", `id=eq.${encodeURIComponent(booking.id)}`, { status, updated_at: new Date().toISOString() });
      const record = updated?.[0] || { ...booking, status };
      const notification = { CONFIRMED: "confirmed", REJECTED: "rejected", CANCELLED: "cancelled" }[status];
      if (notification) await Promise.allSettled([sendGuestNotification(notification, record)]);
      if (status === "CANCELLED") await Promise.allSettled([sendAdminNotification("Villa Lavanda booking cancelled", [{ label: "Reference", value: record.booking_reference }])]);
      sendJson(response, 200, record);
      return;
    }

    if (operation === "payment-instructions") {
      if (!requireMethod(request, response, ["POST", "OPTIONS"])) return;
      if (!requireAdmin(request, response)) return;
      const payload = await readJson(request);
      const booking = await getBooking(payload.booking_id);
      await sendGuestNotification("payment", booking, cleanText(payload.instructions, 1200));
      sendJson(response, 200, { status: "SENT" });
      return;
    }

    sendJson(response, 404, { error: "Unknown booking action." });
  } catch (error) {
    handleError(response, error);
  }
}

module.exports = handler;
module.exports.normalizeBooking = normalizeBooking;
