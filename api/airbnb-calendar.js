// Expose only blocked date ranges to the public calendar, never guest metadata.
function publicAvailabilityCalendar(raw) {
  const lines = raw.replace(/\r?\n[ \t]/g, "").split(/\r?\n/).map(line => line.trim());
  if (lines[0] !== "BEGIN:VCALENDAR" || !lines.includes("END:VCALENDAR")) {
    throw new Error("Invalid calendar");
  }
  const output = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Villa Lavanda//Availability//EN"];
  let event = null;
  let index = 0;
  const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  function dateOnly(value) {
    const date = value.slice(0, 8);
    if (!/^\d{8}$/.test(date)) throw new Error("Invalid date");
    const iso = date.slice(0,4) + "-" + date.slice(4,6) + "-" + date.slice(6,8);
    const parsed = new Date(iso + "T00:00:00Z");
    if (isNaN(parsed.valueOf()) || parsed.toISOString().slice(0,10) !== iso) throw new Error("Invalid date");
    return date;
  }
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      if (event) throw new Error("Invalid event");
      event = {};
    } else if (line === "END:VEVENT") {
      if (!event || !event.DTSTART || !event.DTEND || event.DTEND <= event.DTSTART) {
        throw new Error("Invalid event dates");
      }
      output.push("BEGIN:VEVENT", "UID:" + event.DTSTART + "-" + event.DTEND + "-" + (++index) + "@villalavanda.casa",
        "DTSTAMP:" + timestamp, "DTSTART;VALUE=DATE:" + event.DTSTART,
        "DTEND;VALUE=DATE:" + event.DTEND, "SUMMARY:Unavailable", "END:VEVENT");
      event = null;
    } else if (event) {
      const match = /^(DTSTART|DTEND)(?:;[^:]*)?:(.*)$/.exec(line);
      if (match) event[match[1]] = dateOnly(match[2]);
    }
  }
  if (event) throw new Error("Incomplete event");
  return output.concat(["END:VCALENDAR", ""]).join("\r\n");
}

module.exports = async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (request.method === "OPTIONS") {
    response.status(204).end();
    return;
  }
  const feedUrl = process.env.AIRBNB_ICS_URL;
  if (!feedUrl || typeof feedUrl !== "string") {
    response.status(503).json({ error: "Airbnb calendar sync is not configured." });
    return;
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(feedUrl);
  } catch {
    response.status(400).json({ error: "Invalid Airbnb calendar URL." });
    return;
  }
  if (parsedUrl.protocol !== "https:") {
    response.status(400).json({ error: "Calendar URL must use HTTPS." });
    return;
  }
  try {
    const calendarResponse = await fetch(parsedUrl.href, {
      headers: { "User-Agent": "VillaLavandaCalendar/1.0" }
    });
    if (!calendarResponse.ok) {
      response.status(calendarResponse.status).json({ error: "Airbnb calendar request failed." });
      return;
    }
    const calendarText = publicAvailabilityCalendar(await calendarResponse.text());
    response.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    response.setHeader("Content-Type", "text/calendar; charset=utf-8");
    response.status(200).send(calendarText);
  } catch {
    response.status(502).json({ error: "Unable to fetch Airbnb calendar." });
  }
};
