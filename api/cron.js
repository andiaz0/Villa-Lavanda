const { handleError, requireMethod, sendJson } = require("./_lib/http");
const { select, update } = require("./_lib/supabase");
const { sendGuestNotification } = require("./_lib/email");

function skopjeTomorrow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Skopje",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
  const todayUtc = Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day));
  return new Date(todayUtc + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

module.exports = async function handler(request, response) {
  if (!requireMethod(request, response, ["GET", "POST", "OPTIONS"])) return;
  const token = request.headers.authorization?.replace("Bearer ", "") || request.query?.token;

  if (!process.env.CRON_SECRET || token !== process.env.CRON_SECRET) {
    sendJson(response, 401, { error: "Cron authentication required." });
    return;
  }

  try {
    const tomorrow = skopjeTomorrow();
    const bookings = await select("bookings", `status=eq.CONFIRMED&check_in=eq.${tomorrow}&checkin_reminder_sent_at=is.null&select=*`);
    const results = await Promise.allSettled(
      bookings.map(async (booking) => {
        const result = await sendGuestNotification("reminder", booking);
        if (result.sent) await update("bookings", `id=eq.${encodeURIComponent(booking.id)}`, { checkin_reminder_sent_at: new Date().toISOString() });
      })
    );
    sendJson(response, 200, { processed: bookings.length, sent: results.filter((item) => item.status === "fulfilled").length });
  } catch (error) {
    handleError(response, error);
  }
};
