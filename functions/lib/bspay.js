// @ts-nocheck
const credentials = require("../credentials");

const BSPAY_API_BASE = process.env.BSPAY_API_BASE || credentials.BSPAY_API_BASE || "https://api.bspay.co";

let cachedToken = null;
let tokenExpiresAt = 0; // timestamp em ms

/**
 * Obtém ou renova o Bearer token OAuth2 da BSPAY com cache em memória
 */
async function getAccessToken() {
  const clientId = process.env.BSPAY_CLIENT_ID || credentials.BSPAY_CLIENT_ID;
  const clientSecret = process.env.BSPAY_CLIENT_SECRET || credentials.BSPAY_CLIENT_SECRET;

  if (!clientId) {
    throw new Error("BSPAY_CLIENT_ID não configurado.");
  }
  if (!clientSecret) {
    throw new Error("BSPAY_CLIENT_SECRET não configurado. Por favor, adicione sua chave secreta no arquivo .env");
  }

  // Se já temos um token válido e falta mais de 60 segundos para expirar, reutiliza
  if (cachedToken && Date.now() < (tokenExpiresAt - 60000)) {
    return cachedToken;
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(`${BSPAY_API_BASE}/v2/oauth/token`, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${basicAuth}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ grant_type: "client_credentials" }),
      signal: controller.signal
    });
    clearTimeout(timeout);

    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.access_token) {
      const errMsg = data.error?.message || data.error_description || data.message || `Erro HTTP ${res.status}`;
      const errCode = data.error?.code || data.error || "AUTH_FAILED";
      const err = new Error(`[BSPAY OAuth] Falha na autenticação (${errCode}): ${errMsg}`);
      err.code = errCode;
      err.details = data;
      throw err;
    }

    cachedToken = data.access_token;
    // expires_in em segundos (geralmente 3600)
    const expiresIn = Number(data.expires_in) || 3600;
    tokenExpiresAt = Date.now() + (expiresIn * 1000);

    console.log(`[BSPAY OAuth] Token obtido com sucesso. Expira em ${expiresIn}s.`);
    return cachedToken;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Faz requisições autenticadas para a API BSPAY
 */
async function bspayRequest(endpoint, options = {}) {
  const token = await getAccessToken();
  const url = `${BSPAY_API_BASE}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json",
    "Accept": "application/json",
    ...(options.headers || {})
  };

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 25000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal
    });
    clearTimeout(timeout);

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Cria uma cobrança PIX (Cashin)
 */
async function createCashin({ amount, externalId, payer, postbackUrl, split, description = "IGAMMING", phone }) {
  const prodName = description || "IGAMMING";
  const numAmount = Number(Number(amount).toFixed(2));
  const payerPhone = phone || (payer && (payer.phone || payer.telephone || payer.cellphone || payer.mobile_phone)) || "";

  const payload = {
    amount: numAmount,
    currency: "BRL",
    external_id: externalId,
    description: prodName,
    product: prodName,
    product_name: prodName,
    items: [
      {
        title: prodName,
        name: prodName,
        unit_price: numAmount,
        quantity: 1
      }
    ],
    postback_url: postbackUrl,
    payer: {
      name: payer.name,
      document: payer.document,
      ...(payer.email ? { email: payer.email } : {}),
      ...(payerPhone ? {
        phone: payerPhone,
        telephone: payerPhone,
        cellphone: payerPhone,
        mobile_phone: payerPhone
      } : {})
    },
    ...(payerPhone ? {
      phone: payerPhone,
      telephone: payerPhone,
      cellphone: payerPhone,
      mobile_phone: payerPhone
    } : {})
  };

  if (split && Array.isArray(split) && split.length > 0) {
    payload.split = split;
  }

  const res = await bspayRequest("/v2/transactions/cashin", {
    method: "POST",
    headers: {
      "external_id": externalId
    },
    body: JSON.stringify(payload)
  });

  return res;
}

/**
 * Consulta transação por transaction_id ou external_id
 */
async function getTransaction({ transactionId, externalId }) {
  const payload = {
    page: 1,
    page_size: 1
  };
  if (transactionId) payload.transaction_id = String(transactionId);
  if (externalId) payload.external_id = String(externalId);

  const res = await bspayRequest("/v2/account/transactions/list", {
    method: "POST",
    body: JSON.stringify(payload)
  });

  return res;
}

/**
 * Consulta saldo da conta BSPAY
 */
async function getBalance() {
  return await bspayRequest("/v2/account/balance", { method: "GET" });
}

module.exports = {
  getAccessToken,
  bspayRequest,
  createCashin,
  getTransaction,
  getBalance,
  BSPAY_API_BASE
};
