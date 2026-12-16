// @ts-nocheck
const PINKPAY_BASE = process.env.PINKPAY_API_BASE || "https://api.pinkpay.me/v1";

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
  const credentials = require("./credentials");
  const PINKPAY_PUBLIC_KEY = process.env.PINKPAY_PUBLIC_KEY || credentials.PINKPAY_PUBLIC_KEY || "pinkpay_live_cuNPaUiSrg1eaPKEQkf6KvVlzfqWQGM6";
  const PINKPAY_SECRET_KEY = process.env.PINKPAY_SECRET_KEY || process.env.PINKPAY_API_KEY || credentials.PINKPAY_SECRET_KEY || "sk_live_qfTv4SoFKCFlzbGuQgkjbGYki0NcIgzM";

  const authPair = PINKPAY_PUBLIC_KEY ? `${PINKPAY_PUBLIC_KEY}:${PINKPAY_SECRET_KEY}` : `${PINKPAY_SECRET_KEY}:${PINKPAY_SECRET_KEY}`;
  const basicAuth = "Basic " + Buffer.from(authPair).toString("base64");

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const resp = await fetch(`${PINKPAY_BASE}/payment-transaction/test`, {
      method: "GET",
      headers: {
        "accept": "application/json",
        "authorization": basicAuth,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await resp.text();
    let parsed;
    try { parsed = JSON.parse(text); } catch { parsed = text; }

    return jsonResponse(resp.status, {
      endpoint: `${PINKPAY_BASE}/payment-transaction/test`,
      http_status: resp.status,
      secretKey_configured: Boolean(PINKPAY_SECRET_KEY),
      publicKey_configured: Boolean(PINKPAY_PUBLIC_KEY),
      response: parsed,
    });
  } catch (err) {
    return jsonResponse(502, {
      error: "Falha de conexão com PinkPay",
      message: err.message,
    });
  }
};
