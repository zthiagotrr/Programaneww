// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

const GORILLAPAY_BASE = process.env.GORILLAPAY_API_BASE || "https://api.gorillapay.tech/api/v1/external";

async function sendUtmifyPaid(txData, transactionId) {
  const UTMIFY_TOKEN = (process.env.UTMIFY_TOKEN && process.env.UTMIFY_TOKEN !== "your_utmify_token_here")
    ? process.env.UTMIFY_TOKEN
    : "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh";
  if (!UTMIFY_TOKEN) return;

  try {
    const rawAmt          = Number(txData.amount || 71.20);
    const amountReais     = rawAmt >= 1000 ? (rawAmt / 100) : rawAmt;
    const amountCents     = Math.round(amountReais * 100);
    const gatewayFeeCents = Math.round(amountCents * 0.02);

    const payload = {
      orderId:       String(transactionId),
      platform:      "GorillaPay",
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
        id:           "loja-shopify-br-001",
        name:         "SHOPIFY LOJA 03",
        planId:       "loja-shopify-br-001",
        planName:     "SHOPIFY LOJA 03",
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

/**
 * Normaliza o status retornado pela GorillaPay para o padrão interno do projeto.
 * Status GorillaPay:
 *   approved, paid, completed  → paid
 *   pending, waiting           → pending
 *   failed, cancelled, refused → cancelled
 *   expired                    → expired
 *   refunded                   → refunded
 *   chargeback                 → chargeback
 */
function mapStatus(rawStatus) {
  const s = (rawStatus || "").toLowerCase();

  if (["approved", "paid", "completed"].includes(s))               return { status: "paid",        paid: true  };
  if (["cancelled", "canceled", "failed", "refused", "rejected"].includes(s)) return { status: "cancelled",   paid: false };
  if (["expired"].includes(s))                                     return { status: "expired",     paid: false };
  if (["refunded", "reversed"].includes(s))                        return { status: "refunded",    paid: false };
  if (["chargeback"].includes(s))                                  return { status: "chargeback",  paid: false };
  if (["under_review", "in_review", "processing"].includes(s))     return { status: "processing",  paid: false };
  return                                                                  { status: "pending",     paid: false };
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const GORILLAPAY_API_KEY = process.env.GORILLAPAY_API_KEY || "sk_live_0HFS4oYJXYINyrzBghW7Id6gnjOtkqW8";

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

  if (!GORILLAPAY_API_KEY) {
    return jsonResponse(401, { success: false, error: "GORILLAPAY_API_KEY não configurada" });
  }

  let transactionId =
    event.queryStringParameters?.id ||
    event.queryStringParameters?.transactionId;

  if (event.httpMethod === "POST") {
    try {
      const b = event.body ? JSON.parse(event.body) : {};
      transactionId = b?.transactionId || b?.id || transactionId;
    } catch {}
  }

  if (!transactionId) {
    return jsonResponse(400, { success: false, error: "Informe o transactionId" });
  }

  // ── Consulta GorillaPay ──────────────────────────────────────────────────
  // GET /v1/external/charges/:id
  let text = "";
  try {
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 10000);

    const resp = await fetch(
      `${GORILLAPAY_BASE}/charges/${encodeURIComponent(transactionId)}`,
      {
        method:  "GET",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key":    GORILLAPAY_API_KEY,
        },
        signal: controller.signal,
      }
    );
    text = await resp.text();
    clearTimeout(timeout);

    console.log("[CHECK-GORILLAPAY] HTTP status:", resp.status, "| Raw:", text.substring(0, 200));
  } catch (err) {
    return jsonResponse(502, { success: false, error: "Falha ao consultar status: " + String(err.message || err) });
  }

  let parsed = {};
  try { parsed = JSON.parse(text); } catch { parsed = {}; }

  const chargeData = parsed.data || parsed;
  const rawStatus = (
    chargeData.status ||
    chargeData.payment_status ||
    parsed.status ||
    "pending"
  );

  const { status, paid } = mapStatus(rawStatus);

  console.log("[CHECK-GORILLAPAY]", transactionId, "→ raw:", rawStatus, "→ normalized:", status);

  let txAmount = null;
  // ── Atualizar Supabase ───────────────────────────────────────────────────
  try {
    const supabase = getSupabase();

    if (paid) {
      const { data: txData } = await supabase
        .from("transactions")
        .select("status,customer_name,customer_email,customer_phone,customer_cpf,amount,created_at,utm_source,utm_campaign,utm_medium,utm_content,utm_term")
        .eq("transaction_id", transactionId)
        .single();
      txAmount = txData?.amount;

      const alreadyPaid = txData?.status === "paid";
      await supabase
        .from("transactions")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("transaction_id", transactionId);

      // Só dispara UTMify se ainda não tinha sido marcado como pago (evita duplicata)
      if (!alreadyPaid && txData) await sendUtmifyPaid(txData, transactionId);
    } else {
      await supabase
        .from("transactions")
        .update({ status })
        .eq("transaction_id", transactionId);
    }
  } catch (err) {
    console.error("[Supabase] Erro (continuando):", err.message);
  }

  const rawAmt = Number(chargeData.amount || parsed.amount);
  let amountReais = 71.20;
  if (txAmount) {
    amountReais = Number(txAmount);
  } else if (rawAmt) {
    amountReais = rawAmt >= 1000 ? (rawAmt / 100) : rawAmt;
  }

  return jsonResponse(200, {
    success:       true,
    transactionId,
    status,
    paid,
    raw_status:    rawStatus,
    amount:        amountReais,
    amount_reais:  amountReais,
    amount_cents:  Math.round(amountReais * 100),
    paid_at:       chargeData.paid_at || null,
  });
};
