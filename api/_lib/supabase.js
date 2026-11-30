function getConfiguration() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    const error = new Error("Booking storage is not configured.");
    error.statusCode = 503;
    throw error;
  }

  return { url: url.replace(/\/$/, ""), serviceRoleKey };
}

async function supabaseRequest(path, options = {}) {
  const { url, serviceRoleKey } = getConfiguration();
  const response = await fetch(`${url}${path}`, {
    ...options,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: options.prefer || "return=representation",
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  const payload = body ? JSON.parse(body) : null;

  if (!response.ok) {
    const error = new Error(payload?.message || payload?.hint || "Database request failed.");
    error.statusCode = response.status >= 500 ? 502 : response.status;
    throw error;
  }

  return payload;
}

function rpc(name, body) {
  return supabaseRequest(`/rest/v1/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(body)
  });
}

function select(table, query) {
  return supabaseRequest(`/rest/v1/${table}?${query}`, { method: "GET" });
}

function insert(table, record) {
  return supabaseRequest(`/rest/v1/${table}`, { method: "POST", body: JSON.stringify(record) });
}

function update(table, query, record) {
  return supabaseRequest(`/rest/v1/${table}?${query}`, { method: "PATCH", body: JSON.stringify(record) });
}

module.exports = { insert, rpc, select, update };
