// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

const PINKPAY_BASE = process.env.PINKPAY_API_BASE || "https://api.pinkpay.me/v1";

async function sendUtmifyPaid(txData, transactionId) {
  const UTMIFY_TOKEN = (process.env.UTMIFY_TOKEN && process.env.UTMIFY_TOKEN !== "your_utmify_token_here")
    ? process.env.UTMIFY_TOKEN
    : "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh";
  if (!UTMIFY_TOKEN) return;

  try {
    const rawAmt          = Number(txData.amount || 127.30);
    const amountReais     = rawAmt >= 1000 ? (rawAmt / 100) : rawAmt;
    const amountCents     = Math.round(amountReais * 100);
    const gatewayFeeCents = Math.round(amountCents * 0.02);

    const payload = {
      orderId:       String(transactionId),
      platform:      "PinkPay",
      paymentMethod: "pix",
      status:        "paid",
      createdAt:     txData.created_at || new Date().toISOString().replace("T", " ").slice(0, 19),
      approvedDate:  new Date().toISOString().replace("T", " ").slice(0, 19),
      refundedAt:    null,
      customer: {
        name:     txData.customer_name  || "Cliente",
        email:    txData.customer_email || "cliente@email.com",
        phone:    txData.customer_phone || "11999999999",
        document: txData.customer_cpf   || null,
        country:  "BR",
        ip:       "177.0.0.1",
      },
      products: [{
        id:           "loja-flores-001",
        name:         "Loja de Flores",
        planId:       "loja-flores-001",
        planName:     "Loja de Flores",
        quantity:     1,
        priceInCents: amountCents,
      }],
      trackingParameters: {
        utm_source:   txData.utm_source   || null,
        utm_campaign: txData.utm_campaign || null,
        utm_medium:   txData.utm_medium   || null,
        utm_content:  txData.utm_content  || null,
        utm_term:     txData.utm_term     || null,
        src:          txData.src          || null,
        sck:          txData.sck          || null,
      },
      commission: {
        totalPriceInCents:     amountCents,
        gatewayFeeInCents:     gatewayFeeCents,
        userCommissionInCents: amountCents - gatewayFeeCents,
        currency:              "BRL",
      },
      isTest: false,
    };

    const ctrl = new AbortController();
    const tid  = setTimeout(() => ctrl.abort(), 4000);
    const resp = await fetch("https://api.utmify.com.br/api-credentials/orders", {
      method:  "POST",
      headers: { "Content-Type": "application/json", "x-api-token": UTMIFY_TOKEN },
      body:    JSON.stringify(payload),
      signal:  ctrl.signal,
    });
    clearTimeout(tid);
    const resText = await resp.text();
    console.log("[UTMify] ✓ Paid enviado:", transactionId, "Status:", resp.status, resText);
  } catch (err) {
    console.error("[UTMify]", err.message);
  }
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type":                 "application/json; charset=utf-8",
      "Access-Control-Allow-Origin":  "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

function mapStatus(rawStatus) {
  const s = (rawStatus || "").toUpperCase();

  if (["PAID", "APPROVED", "CONFIRMED", "COMPLETED"].includes(s)) return { status: "paid", paid: true };
  if (["CANCELLED", "CANCELED", "FAILED", "REFUSED", "REJECTED"].includes(s)) return { status: "cancelled", paid: false };
  if (["EXPIRED"].includes(s)) return { status: "expired", paid: false };
  if (["REFUNDED", "REVERSED"].includes(s)) return { status: "refunded", paid: false };
  if (["CHARGEBACK"].includes(s)) return { status: "chargeback", paid: false };
  if (["PROCESSING", "IN_ANALYSIS"].includes(s)) return { status: "processing", paid: false };
  return { status: "pending", paid: false };
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const credentials = require("./credentials");
  const PINKPAY_PUBLIC_KEY = process.env.PINKPAY_PUBLIC_KEY || credentials.PINKPAY_PUBLIC_KEY || "pinkpay_live_cuNPaUiSrg1eaPKEQkf6KvVlzfqWQGM6";
  const PINKPAY_SECRET_KEY = process.env.PINKPAY_SECRET_KEY || process.env.PINKPAY_API_KEY || credentials.PINKPAY_SECRET_KEY || "sk_live_qfTv4SoFKCFlzbGuQgkjbGYki0NcIgzM";

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin":  "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      },
      body: "",
    };
  }

  let transactionId =
    event.queryStringParameters?.id ||
    event.queryStringParameters?.transactionId;

  if (event.httpMethod === "POST") {
    try {
      const b = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
      transactionId = b?.transactionId || b?.id || transactionId;
    } catch {}
  }

  if (!transactionId) {
    return jsonResponse(400, { success: false, error: "Informe o transactionId" });
  }

  let rawStatus = "PENDING";
  let paid = false;
  let status = "pending";
  let amountReais = 127.30;

  // 1. Tenta consultar diretamente a API da PinkPay
  const authPair = `${PINKPAY_PUBLIC_KEY}:${PINKPAY_SECRET_KEY}`;
  const basicAuth = "Basic " + Buffer.from(authPair).toString("base64");

  try {
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 8000);

    const resp = await fetch(
      `${PINKPAY_BASE}/payment-transaction/${encodeURIComponent(transactionId)}`,
      {
        method:  "GET",
        headers: {
          "accept": "application/json",
          "authorization": basicAuth,
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (resp.ok) {
      const text = await resp.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch {}
      const txData = parsed.data || parsed;
      rawStatus = txData.status || parsed.status || "PENDING";
      const mapped = mapStatus(rawStatus);
      paid = mapped.paid;
      status = mapped.status;
      if (txData.amount) {
        amountReais = txData.amount >= 1000 ? (txData.amount / 100) : txData.amount;
      }
    }
  } catch (err) {
    console.warn("[CHECK-PINKPAY] Consulta direta PinkPay falhou ou timeout:", err.message);
  }

  // 2. Consulta também o Supabase (para webhooks recebidos)
  try {
    const supabase = getSupabase();
    if (supabase) {
      const { data: dbTx } = await supabase
        .from("transactions")
        .select("*")
        .eq("transaction_id", String(transactionId))
        .single();

      if (dbTx) {
        if (dbTx.amount) amountReais = Number(dbTx.amount);
        if (dbTx.status === "paid" || dbTx.status === "approved") {
          paid = true;
          status = "paid";
          rawStatus = dbTx.status;
        }
      }
    }
  } catch (e) {
    console.warn("[CHECK-PINKPAY] Consulta Supabase:", e.message);
  }

  // 3. Se identificado como pago, dispara UTMify caso ainda não disparado (com dados completos de UTM)
  if (paid) {
    sendUtmifyPaid(dbTx || { amount: amountReais }, transactionId).catch(() => {});
  }

  return jsonResponse(200, {
    success: true,
    paid,
    status,
    raw_status: rawStatus,
    transactionId: String(transactionId),
    amount: amountReais,
  });
};
