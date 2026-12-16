// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

const BSPAY_IPS = [
  "185.193.127.186",
  "2a0a:3840:1337:127::b9c1:7fba:1337"
];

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

function getClientIp(event) {
  const headers = event.headers || {};
  const xForwardedFor = headers["x-forwarded-for"] || headers["X-Forwarded-For"];
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }
  return headers["client-ip"] || headers["x-real-ip"] || "127.0.0.1";
}

async function sendUtmifyPaid(data, transactionId) {
  const UTMIFY_TOKEN = (process.env.UTMIFY_TOKEN && process.env.UTMIFY_TOKEN !== "your_utmify_token_here")
    ? process.env.UTMIFY_TOKEN
    : "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh";
  if (!UTMIFY_TOKEN) return;

  try {
    const rawAmount       = Number(data.amount || 127.30);
    const amountCents     = rawAmount < 1000 ? Math.round(rawAmount * 100) : Math.round(rawAmount);
    const gatewayFeeCents = Math.round(amountCents * 0.02);
    const customer        = data.customer || data.payer || {};

    const payload = {
      orderId:       String(transactionId),
      platform:      "BSPAY",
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
        id:           "igamming-001",
        name:         "IGAMMING",
        planId:       "igamming-001",
        planName:     "IGAMMING",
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
    console.log("[UTMify Webhook BSPAY] ✓ Status:", resp.status, "for", transactionId, resText);
  } catch (err) {
    console.error("[UTMify Webhook BSPAY]", err.message);
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-BSPay-Event",
        "Access-Control-Allow-Methods": "POST,OPTIONS",
      },
      body: "",
    };
  }

  // Validação de IP (whitelist BSPAY)
  const clientIp = getClientIp(event);
  const bypassIpCheck = process.env.BSPAY_BYPASS_IP_CHECK === "true" || process.env.NODE_ENV === "development" || clientIp === "127.0.0.1";
  
  if (!bypassIpCheck && !BSPAY_IPS.includes(clientIp)) {
    console.warn(`[WEBHOOK-BSPAY] Acesso negado para IP não autorizado: ${clientIp}`);
    return jsonResponse(403, { error: "Forbidden: Unauthorized IP" });
  }

  let body = {};
  try {
    body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
  } catch {
    return jsonResponse(400, { error: "JSON inválido" });
  }

  const eventName = (event.headers && (event.headers["x-bspay-event"] || event.headers["X-BSPay-Event"])) || body.event || body.type || "";
  console.log(`[WEBHOOK-BSPAY] Evento '${eventName}' recebido de ${clientIp}:`, JSON.stringify(body).substring(0, 300));

  const txData = body.data || body;
  const transactionId = String(txData.transaction_id || txData.id || body.transaction_id || "");
  const externalId = String(txData.external_id || body.external_id || "");

  if (!transactionId && !externalId) {
    return jsonResponse(400, { error: "Identificador (transaction_id ou external_id) não encontrado no payload" });
  }

  const supabase = getSupabase();
  let dbTx = null;

  if (supabase) {
    try {
      const query = supabase.from("transactions").select("*");
      if (transactionId && externalId) {
        query.or(`transaction_id.eq.${transactionId},external_ref.eq.${externalId}`);
      } else if (transactionId) {
        query.eq("transaction_id", transactionId);
      } else {
        query.eq("external_ref", externalId);
      }
      const { data } = await query.maybeSingle();
      dbTx = data;
    } catch (err) {
      console.warn("[WEBHOOK-BSPAY] Erro na consulta do Supabase:", err.message);
    }
  }

  const targetId = transactionId || dbTx?.transaction_id || externalId;

  // Trata os eventos BSPAY
  if (eventName === "cashin.confirmed" || eventName === "pix.paid" || body.status === "confirmed") {
    if (supabase && targetId) {
      try {
        await supabase
          .from("transactions")
          .update({ status: "paid", updated_at: new Date().toISOString() })
          .or(`transaction_id.eq.${targetId},external_ref.eq.${targetId}`);
        console.log(`[Supabase] ✓ Status atualizado para 'paid' em ${targetId}`);
      } catch (err) {
        console.error("[Supabase Webhook Erro]", err.message);
      }
    }

    const dataToSend = dbTx ? {
      ...txData,
      amount: dbTx.amount || txData.amount,
      customer: {
        name: dbTx.customer_name || txData.payer?.name,
        email: dbTx.customer_email || txData.payer?.email,
        phone: dbTx.customer_phone || txData.payer?.phone,
        document: dbTx.customer_cpf || txData.payer?.document,
      },
      metadata: {
        utm_source: dbTx.utm_source,
        utm_campaign: dbTx.utm_campaign,
        utm_medium: dbTx.utm_medium,
        utm_content: dbTx.utm_content,
        utm_term: dbTx.utm_term,
      }
    } : txData;

    sendUtmifyPaid(dataToSend, targetId).catch(() => {});
  } else if (eventName === "cashin.refunded") {
    if (supabase && targetId) {
      await supabase
        .from("transactions")
        .update({ status: "refunded", updated_at: new Date().toISOString() })
        .or(`transaction_id.eq.${targetId},external_ref.eq.${targetId}`)
        .catch(err => console.error(err.message));
    }
  } else if (eventName === "chargeback.opened") {
    if (supabase && targetId) {
      await supabase
        .from("transactions")
        .update({ status: "chargeback", updated_at: new Date().toISOString() })
        .or(`transaction_id.eq.${targetId},external_ref.eq.${targetId}`)
        .catch(err => console.error(err.message));
    }
  }

  return jsonResponse(200, { success: true, event: eventName, transaction_id: targetId });
};
