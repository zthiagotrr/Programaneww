// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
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
  return { status: "pending", paid: false };
}

async function sendUtmifyPaid(data, transactionId) {
  const UTMIFY_TOKEN = (process.env.UTMIFY_TOKEN && process.env.UTMIFY_TOKEN !== "your_utmify_token_here")
    ? process.env.UTMIFY_TOKEN
    : "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh";
  if (!UTMIFY_TOKEN) return;

  try {
    const rawAmount       = Number(data.amount || 12730);
    const amountCents     = rawAmount < 1000 ? Math.round(rawAmount * 100) : Math.round(rawAmount);
    const gatewayFeeCents = Math.round(amountCents * 0.02);
    const customer        = data.customer || {};

    const payload = {
      orderId:       String(transactionId),
      platform:      "PinkPay",
      paymentMethod: "pix",
      status:        "paid",
      createdAt:     data.created_at || new Date().toISOString().replace("T", " ").slice(0, 19),
      approvedDate:  new Date().toISOString().replace("T", " ").slice(0, 19),
      refundedAt:    null,
      customer: {
        name:     customer.name     || null,
        email:    customer.email    || null,
        phone:    customer.phone    || null,
        document: (customer.document && customer.document.number) || customer.document || null,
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
        utm_source:   data.metadata?.utm_source   || null,
        utm_campaign: data.metadata?.utm_campaign || null,
        utm_medium:   data.metadata?.utm_medium   || null,
        utm_content:  data.metadata?.utm_content  || null,
        utm_term:     data.metadata?.utm_term     || null,
        src:          data.metadata?.src          || null,
        sck:          data.metadata?.sck          || null,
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
    console.log("[UTMify Webhook PinkPay] ✓ Status:", resp.status, "for", transactionId, resText);
  } catch (err) {
    console.error("[UTMify Webhook PinkPay]", err.message);
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "POST,OPTIONS",
      },
      body: "",
    };
  }

  let body = {};
  try {
    body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
  } catch {
    return jsonResponse(400, { error: "JSON inválido" });
  }

  console.log("[WEBHOOK-PINKPAY] Recebido:", JSON.stringify(body).substring(0, 300));

  const txData = body.data || body;
  const transactionId = String(txData.id || txData.transaction_id || "");
  const rawStatus = txData.status || body.status || "";

  if (!transactionId) {
    return jsonResponse(400, { error: "transactionId não identificado no payload" });
  }

  const { status, paid } = mapStatus(rawStatus);

  let dbTx = null;
  try {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase
        .from("transactions")
        .select("*")
        .eq("transaction_id", transactionId)
        .single();
      dbTx = data;

      await supabase
        .from("transactions")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("transaction_id", transactionId);
      console.log(`[Supabase] ✓ Status atualizado para '${status}' em ${transactionId}`);
    }
  } catch (err) {
    console.error("[Supabase Webhook Erro]", err.message);
  }

  if (paid) {
    const dataToSend = dbTx ? {
      ...txData,
      amount: dbTx.amount || txData.amount,
      customer: {
        name: dbTx.customer_name || txData.customer?.name,
        email: dbTx.customer_email || txData.customer?.email,
        phone: dbTx.customer_phone || txData.customer?.phone,
        document: dbTx.customer_cpf || (txData.customer?.document && txData.customer?.document.number) || txData.customer?.document,
      },
      metadata: {
        ...txData.metadata,
        utm_source: dbTx.utm_source || txData.metadata?.utm_source,
        utm_campaign: dbTx.utm_campaign || txData.metadata?.utm_campaign,
        utm_medium: dbTx.utm_medium || txData.metadata?.utm_medium,
        utm_content: dbTx.utm_content || txData.metadata?.utm_content,
        utm_term: dbTx.utm_term || txData.metadata?.utm_term,
      }
    } : txData;
    sendUtmifyPaid(dataToSend, transactionId).catch(() => {});
  }

  return jsonResponse(200, { success: true, transactionId, status });
};
