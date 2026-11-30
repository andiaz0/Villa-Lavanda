const { handleError, requireMethod, sendJson } = require("./_lib/http");

function requireGoogleConfiguration() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!apiKey || !placeId) {
    const error = new Error("Google reviews are not configured.");
    error.statusCode = 503;
    throw error;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(placeId)) {
    const error = new Error("Google Place ID is invalid.");
    error.statusCode = 500;
    throw error;
  }
  return { apiKey, placeId };
}

function normalizePlaceDetails(place) {
  return {
    name: place.displayName?.text || "Villa Lavanda",
    rating: Number(place.rating) || null,
    userRatingCount: Number(place.userRatingCount) || 0,
    googleMapsUri: place.googleMapsUri || null,
    reviews: Array.isArray(place.reviews)
      ? place.reviews.slice(0, 5).map((review) => ({
        author: review.authorAttribution?.displayName || "Google guest",
        authorUri: review.authorAttribution?.uri || "",
        rating: Number(review.rating) || 0,
        text: review.text?.text || "",
        published: review.relativePublishTimeDescription || ""
      }))
      : []
  };
}

async function fetchGoogleReviews() {
  const { apiKey, placeId } = requireGoogleConfiguration();
  const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "displayName,rating,userRatingCount,reviews,googleMapsUri"
    }
  });
  if (!response.ok) {
    const error = new Error("Google reviews request failed.");
    error.statusCode = 502;
    throw error;
  }
  return normalizePlaceDetails(await response.json());
}

async function handler(request, response) {
  if (!requireMethod(request, response, ["GET", "OPTIONS"])) return;
  if (request.query?.source && request.query.source !== "google") {
    sendJson(response, 404, { error: "Unknown review source." });
    return;
  }

  try {
    response.setHeader("Cache-Control", "no-store");
    sendJson(response, 200, await fetchGoogleReviews());
  } catch (error) {
    handleError(response, error);
  }
}

module.exports = handler;
module.exports.normalizePlaceDetails = normalizePlaceDetails;
