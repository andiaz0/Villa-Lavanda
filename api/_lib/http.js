function sendJson(response, statusCode, payload) {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.status(statusCode).json(payload);
}

async function readJson(request) {
  if (request.body && typeof request.body === "object") {
    return request.body;
  }

  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function requireMethod(request, response, methods) {
  if (request.method === "OPTIONS") {
    response.setHeader("Access-Control-Allow-Origin", process.env.SITE_URL || "https://villalavanda.casa");
    response.setHeader("Access-Control-Allow-Methods", methods.join(", "));
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Admin-Token");
    response.status(204).end();
    return false;
  }

  if (!methods.includes(request.method)) {
    response.setHeader("Allow", methods.join(", "));
    sendJson(response, 405, { error: "Method not allowed." });
    return false;
  }

  return true;
}

function requireAdmin(request, response) {
  const configuredToken = process.env.ADMIN_TOKEN;
  const authorization = request.headers.authorization || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : request.headers["x-admin-token"];

  if (!configuredToken) {
    sendJson(response, 503, { error: "Admin authentication is not configured." });
    return false;
  }

  if (token !== configuredToken) {
    sendJson(response, 401, { error: "Admin authentication required." });
    return false;
  }

  return true;
}

function handleError(response, error) {
  const statusCode = error.statusCode || 500;
  sendJson(response, statusCode, {
    error: statusCode >= 500 ? "The request could not be completed." : error.message
  });
}

module.exports = { handleError, readJson, requireAdmin, requireMethod, sendJson };
