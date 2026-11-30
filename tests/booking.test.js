const assert = require("node:assert/strict");
const test = require("node:test");
const { normalizeBooking } = require("../api/booking");

const booking = {
  first_name: "Ana",
  last_name: "Guest",
  email: "ana@example.com",
  phone: "+38975406404",
  check_in: "2026-12-10",
  check_out: "2026-12-12",
  guests: "6",
  language: "sq"
};

test("booking validation accepts the six-guest villa capacity", () => {
  assert.equal(normalizeBooking(booking).total_guests, 6);
});

test("booking validation rejects groups larger than six", () => {
  assert.throws(() => normalizeBooking({ ...booking, guests: "7" }), /up to 6 guests/);
});
