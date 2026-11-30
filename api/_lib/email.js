const BRAND = "Villa Lavanda";

const copy = {
  en: {
    requestReceived: { subject: "We received your Villa Lavanda booking request", title: "Your request is with us", body: "Thank you for choosing Villa Lavanda. We will review your request and contact you shortly." },
    confirmed: { subject: "Your Villa Lavanda stay is confirmed", title: "Your stay is confirmed", body: "We look forward to welcoming you to Villa Lavanda." },
    rejected: { subject: "Update on your Villa Lavanda booking request", title: "Booking request update", body: "Unfortunately, we cannot confirm these dates. Please contact us for alternatives." },
    cancelled: { subject: "Your Villa Lavanda booking has been cancelled", title: "Booking cancelled", body: "Your booking has been cancelled. Please contact us if you need assistance." },
    payment: { subject: "Villa Lavanda payment instructions", title: "Payment instructions", body: "Please follow the payment instructions shared by Villa Lavanda to secure your booking." },
    reminder: { subject: "Your Villa Lavanda check-in is tomorrow", title: "Your stay begins tomorrow", body: "We look forward to welcoming you. Please confirm your arrival time if you have not already done so." },
    contact: { subject: "We received your Villa Lavanda message", title: "Thank you for contacting us", body: "Your message has reached Villa Lavanda. We will reply shortly." }
  },
  sq: {
    requestReceived: { subject: "E morëm kërkesën tuaj për Villa Lavanda", title: "Kërkesa juaj është pranuar", body: "Faleminderit që zgjodhët Villa Lavanda. Do ta shqyrtojmë kërkesën dhe do t’ju kontaktojmë së shpejti." },
    confirmed: { subject: "Qëndrimi juaj në Villa Lavanda u konfirmua", title: "Qëndrimi juaj është konfirmuar", body: "Me kënaqësi presim t’ju mirëpresim në Villa Lavanda." },
    rejected: { subject: "Përditësim për kërkesën tuaj në Villa Lavanda", title: "Përditësim për rezervimin", body: "Fatkeqësisht nuk mund t’i konfirmojmë këto data. Na kontaktoni për alternativa." },
    cancelled: { subject: "Rezervimi juaj në Villa Lavanda u anulua", title: "Rezervimi u anulua", body: "Rezervimi juaj është anuluar. Na kontaktoni nëse keni nevojë për ndihmë." },
    payment: { subject: "Udhëzime pagese nga Villa Lavanda", title: "Udhëzime për pagesë", body: "Ju lutemi ndiqni udhëzimet e pagesës të dërguara nga Villa Lavanda për të siguruar rezervimin." },
    reminder: { subject: "Check-in në Villa Lavanda është nesër", title: "Qëndrimi juaj fillon nesër", body: "Presim me kënaqësi t’ju mirëpresim. Ju lutemi konfirmoni kohën e ardhjes nëse nuk e keni bërë." },
    contact: { subject: "E morëm mesazhin tuaj për Villa Lavanda", title: "Faleminderit që na kontaktuat", body: "Mesazhi juaj ka arritur te Villa Lavanda. Do t’ju përgjigjemi së shpejti." }
  },
  mk: {
    requestReceived: { subject: "Го добивме вашето барање за Villa Lavanda", title: "Вашето барање е примено", body: "Ви благодариме што ја избравте Villa Lavanda. Ќе го разгледаме барањето и ќе ве контактираме наскоро." },
    confirmed: { subject: "Вашиот престој во Villa Lavanda е потврден", title: "Вашиот престој е потврден", body: "Со задоволство ве очекуваме во Villa Lavanda." },
    rejected: { subject: "Новости за вашето барање во Villa Lavanda", title: "Новости за резервацијата", body: "За жал, не можеме да ги потврдиме овие датуми. Контактирајте нè за алтернативи." },
    cancelled: { subject: "Вашата резервација во Villa Lavanda е откажана", title: "Резервацијата е откажана", body: "Вашата резервација е откажана. Контактирајте нè ако ви треба помош." },
    payment: { subject: "Инструкции за плаќање од Villa Lavanda", title: "Инструкции за плаќање", body: "Следете ги инструкциите за плаќање испратени од Villa Lavanda за да ја обезбедите резервацијата." },
    reminder: { subject: "Вашето пријавување во Villa Lavanda е утре", title: "Вашиот престој започнува утре", body: "Со задоволство ве очекуваме. Потврдете го времето на пристигнување ако сè уште не сте го направиле тоа." },
    contact: { subject: "Го добивме вашето порака за Villa Lavanda", title: "Ви благодариме што нè контактиравте", body: "Вашата порака пристигна до Villa Lavanda. Ќе ви одговориме наскоро." }
  }
};

function locale(language) {
  return copy[language] ? language : "en";
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}

function emailHtml({ title, body, details = [] }) {
  const rows = details.filter((detail) => detail.value).map((detail) => `<tr><td style="padding:8px 0;color:#665873">${escapeHtml(detail.label)}</td><td style="padding:8px 0;text-align:right;font-weight:700;color:#281440">${escapeHtml(detail.value)}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#fcffff;font-family:Arial,sans-serif;color:#281440"><main style="max-width:620px;margin:32px auto;background:#ffffff;border:1px solid #e9dfff"><header style="padding:28px 32px;background:#723cd6;color:#fff"><p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ffe2ae">Tetovo, North Macedonia</p><h1 style="font-family:Georgia,serif;margin:10px 0 0;font-size:32px">${BRAND}</h1></header><section style="padding:32px"><h2 style="font-family:Georgia,serif;font-size:28px;margin:0 0 14px;color:#351764">${escapeHtml(title)}</h2><p style="font-size:16px;line-height:1.65;margin:0 0 20px">${escapeHtml(body)}</p>${rows ? `<table style="width:100%;border-top:1px solid #e9dfff;border-bottom:1px solid #e9dfff;border-collapse:collapse">${rows}</table>` : ""}</section><footer style="padding:20px 32px;background:#fcffff;color:#665873;font-size:13px">Villa Lavanda · Tetovo, North Macedonia</footer></main></body></html>`;
}

async function sendEmail({ to, subject, html }) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    return { sent: false, reason: "EMAIL_NOT_CONFIGURED" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html })
  });

  if (!response.ok) {
    const error = new Error("Email delivery failed.");
    error.statusCode = 502;
    throw error;
  }

  return { sent: true };
}

async function sendGuestNotification(type, booking, extra = "") {
  const message = copy[locale(booking.guest_language)][type];
  if (!message || !booking.guest_email) return { sent: false, reason: "MISSING_RECIPIENT" };
  return sendEmail({
    to: booking.guest_email,
    subject: message.subject,
    html: emailHtml({
      title: message.title,
      body: `${message.body}${extra ? ` ${extra}` : ""}`,
      details: [
        { label: "Reference", value: booking.booking_reference },
        { label: "Check-in", value: booking.check_in },
        { label: "Check-out", value: booking.check_out },
        { label: "Guests", value: booking.total_guests }
      ]
    })
  });
}

async function sendAdminNotification(subject, details = []) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL;
  if (!to) return { sent: false, reason: "MISSING_ADMIN_RECIPIENT" };
  return sendEmail({ to, subject, html: emailHtml({ title: subject, body: "A new update requires your attention in Villa Lavanda Admin.", details }) });
}

module.exports = { copy, emailHtml, sendAdminNotification, sendGuestNotification };
