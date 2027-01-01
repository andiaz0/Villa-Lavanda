const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("public pages have descriptions and canonical sitemap entries", () => {
  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /<loc>https:\/\/www\.villalavanda\.casa\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/www\.villalavanda\.casa\/privacy\.html<\/loc>/);
  for (const file of ["index.html", "privacy.html"]) {
    assert.match(read(file), /name="description"/);
    assert.match(read(file), /rel="canonical"/);
  }
  assert.match(read("robots.txt"), /Sitemap: https:\/\/www\.villalavanda\.casa\/sitemap\.xml/);
});

test("privacy page has one localized heading and page metadata", () => {
  const html = read("privacy.html");
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1);
  assert.match(html, /getElementById\('policy-title'\)\.textContent=labels\[lang\]\[0\]/);
  for (const property of ["og:title", "og:description", "og:url", "og:image"]) assert.ok(html.includes(`property="${property}"`));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema["@type"], "WebPage");
  assert.equal(schema.url, "https://www.villalavanda.casa/privacy.html");
  assert.match(html, /href="\/#gallery"/);
  assert.match(html, /href="\/#availability"/);
});

test("structured data contains business information and visible FAQ answers", () => {
  const html = read("index.html");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  const business = blocks.find((block) => Array.isArray(block["@type"]) && block["@type"].includes("LodgingBusiness"));
  assert.ok(business["@type"].includes("Organization"));
  assert.equal(business.checkinTime, "12:00");
  const faq = blocks.find((block) => block["@type"] === "FAQPage");
  assert.ok(faq.mainEntity.length >= 4);
  for (const item of faq.mainEntity) {
    assert.ok(html.includes(item.name));
    assert.ok(html.includes(item.acceptedAnswer.text));
  }
  for (const language of ["sq", "mk", "en"]) {
    const catalog = JSON.parse(read(`locales/${language}.json`));
    for (const key of ["faq.title", "faq.guests.question", "faq.guests.answer", "faq.pool.question", "faq.pool.answer", "faq.booking.question", "faq.booking.answer", "faq.times.question", "faq.times.answer"]) assert.ok(catalog[key]);
  }
});
