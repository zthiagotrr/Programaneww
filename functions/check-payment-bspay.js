// @ts-nocheck
const { getSupabase } = require("./lib/supabase");
const bspay = require("./lib/bspay");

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
      platform:      "BSPAY",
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
        id:           "igamming-001",
        name:         "IGAMMING",
        planId:       "igamming-001",
        planName:     "IGAMMING",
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

function mapBspayStatus(rawStatus) {
  const s = (rawStatus || "").toUpperCase();
  if (["CONFIRMED", "PAID", "SETTLED", "APPROVED", "COMPLETED", "SUCCESS"].includes(s)) {
    return { status: "paid", paid: true };
  }
  if (["CANCELLED", "CANCELED", "FAILED", "REFUSED", "REJECTED"].includes(s)) {
    return { status: "cancelled", paid: false };
  }
  if (["REFUNDED", "REVERSED"].includes(s)) {
    return { status: "refunded", paid: false };
  }
  if (["CHARGEBACK"].includes(s)) {
    return { status: "chargeback", paid: false };
  }
  if (["PROCESSING", "IN_ANALYSIS"].includes(s)) {
    return { status: "processing", paid: false };
  }
  return { status: "pending", paid: false };
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}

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
    event.queryStringParameters?.transactionId ||
    event.queryStringParameters?.transaction_id ||
    event.queryStringParameters?.external_id;

  if (event.httpMethod === "POST") {
    try {
      const b = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
      transactionId = b?.transactionId || b?.transaction_id || b?.id || b?.external_id || transactionId;
    } catch {}
  }

  if (!transactionId) {
    return jsonResponse(400, { success: false, error: "Informe o transactionId ou id" });
  }

  let dbTx = null;
  const supabase = getSupabase();

  // 1. Verifica no Supabase primeiro
  if (supabase) {
    try {
      const { data } = await supabase
        .from("transactions")
        .select("*")
        .or(`transaction_id.eq.${transactionId},external_ref.eq.${transactionId}`)
        .maybeSingle();

      if (data) {
        dbTx = data;
        const mapped = mapBspayStatus(data.status);
        if (mapped.paid) {
          return jsonResponse(200, {
            success: true,
            paid: true,
            status: "paid",
            amount: data.amount || 127.30,
            transaction_id: data.transaction_id,
            source: "supabase"
          });
        }
      }
    } catch (err) {
      console.warn("[check-payment-bspay] Erro ao consultar Supabase:", err.message);
    }
  }

  // 2. Consulta a API da BSPAY
  try {
    const listRes = await bspay.getTransaction({
      transactionId: transactionId.startsWith("BSPAY-") ? undefined : transactionId,
      externalId: transactionId.startsWith("BSPAY-") ? transactionId : undefined
    });

    if (listRes.ok && listRes.data?.success !== false) {
      const items = Array.isArray(listRes.data?.data)
        ? listRes.data.data
        : (listRes.data?.data?.items || (listRes.data?.data ? [listRes.data.data] : []));

      const tx = items.find(
        t => String(t.transaction_id || t.id) === String(transactionId) || String(t.external_id) === String(transactionId)
      ) || items[0];

      if (tx) {
        const rawStatus = tx.status || "";
        const { status, paid } = mapBspayStatus(rawStatus);
        const amount = Number(tx.amount || dbTx?.amount || 127.30);

        if (paid) {
          // Atualiza banco
          if (supabase && dbTx) {
            try {
              await supabase
                .from("transactions")
                .update({ status: "paid", updated_at: new Date().toISOString() })
                .eq("transaction_id", dbTx.transaction_id);
            } catch (err) {
              console.error("[check-payment-bspay] Erro ao atualizar Supabase:", err.message);
            }
          }

          sendUtmifyPaid(dbTx || { amount, ...tx }, transactionId).catch(() => {});
        }

        return jsonResponse(200, {
          success: true,
          paid,
          status,
          amount,
          transaction_id: tx.transaction_id || tx.id || transactionId,
          source: "bspay_api"
        });
      }
    }
  } catch (err) {
    console.error("[check-payment-bspay] Erro ao consultar BSPAY:", err.message);
  }

  // Fallback para status pendente
  return jsonResponse(200, {
    success: true,
    paid: false,
    status: dbTx?.status || "pending",
    amount: dbTx?.amount || 127.30,
    transaction_id: transactionId,
    source: "fallback"
  });
};
