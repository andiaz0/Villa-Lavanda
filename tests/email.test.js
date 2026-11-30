const assert = require("node:assert/strict");
const test = require("node:test");
const { copy, emailHtml } = require("../api/_lib/email");

test("email catalog contains all guest lifecycle notifications in three languages", () => {
  const required = ["requestReceived", "confirmed", "rejected", "cancelled", "payment", "reminder", "contact"];
  ["en", "sq", "mk"].forEach((language) => {
    required.forEach((key) => {
      assert.ok(copy[language][key].subject);
      assert.ok(copy[language][key].title);
      assert.ok(copy[language][key].body);
    });
  });
});

test("branded email escapes guest-provided content", () => {
  const html = emailHtml({
    title: "Booking request",
    body: "<script>alert(1)</script>",
    details: [{ label: "Guest", value: "A < B" }]
  });
  assert.match(html, /Villa Lavanda/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /A &lt; B/);
});
