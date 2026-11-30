const assert = require("node:assert/strict");
const test = require("node:test");
const { normalizePlaceDetails } = require("../api/reviews");

test("Google Places responses expose only the review fields required by the site", () => {
  const place = normalizePlaceDetails({
    displayName: { text: "Villa Lavanda" },
    rating: 4.8,
    userRatingCount: 12,
    googleMapsUri: "https://maps.google.com/example",
    reviews: [{
      rating: 5,
      text: { text: "Wonderful stay." },
      relativePublishTimeDescription: "a month ago",
      authorAttribution: { displayName: "Guest", uri: "https://google.com/maps/contrib/example" },
      privateField: "must not leave the server"
    }]
  });

  assert.deepEqual(place, {
    name: "Villa Lavanda",
    rating: 4.8,
    userRatingCount: 12,
    googleMapsUri: "https://maps.google.com/example",
    reviews: [{
      author: "Guest",
      authorUri: "https://google.com/maps/contrib/example",
      rating: 5,
      text: "Wonderful stay.",
      published: "a month ago"
    }]
  });
});
