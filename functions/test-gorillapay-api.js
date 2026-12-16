// @ts-nocheck
const GORILLAPAY_BASE = process.env.GORILLAPAY_API_BASE || "https://api.gorillapay.tech/api/v1/external";

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
    body: JSON.stringify(body, null, 2),
  };
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const GORILLAPAY_API_KEY = process.env.GORILLAPAY_API_KEY || "sk_live_0HFS4oYJXYINyrzBghW7Id6gnjOtkqW8";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const resp = await fetch(`${GORILLAPAY_BASE}/payments/methods`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": GORILLAPAY_API_KEY,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await resp.text();
    let parsed;
    try { parsed = JSON.parse(text); } catch { parsed = text; }

    return jsonResponse(resp.status, {
      endpoint: `${GORILLAPAY_BASE}/payments/methods`,
      http_status: resp.status,
      apiKey_configured: Boolean(GORILLAPAY_API_KEY && GORILLAPAY_API_KEY !== "sk_live_xxxxxxxxxxxx"),
      response: parsed,
    });
  } catch (err) {
    return jsonResponse(502, {
      error: "Falha de conexao com GorillaPay",
      message: err.message,
    });
  }
};
