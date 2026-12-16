// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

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
    console.log("[UTMify] ✓ Notify-approved paid enviado:", transactionId, "Status:", resp.status, resText);
  } catch (err) {
    console.error("[UTMify] Notify-approved erro:", err.message);
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      },
      body: "",
    };
  }
  let body = {};
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch (_) {}

  const transactionId = body.id || body.transaction_id || body.idTransaction || event.queryStringParameters?.id;

  if (!transactionId) {
    return jsonResponse(400, { success: false, error: "transactionId ausente" });
  }

  // 1. OBRIGATÓRIO: Verificar com a gateway PinkPay se o pagamento foi REALMENTE efetuado
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const credentials = require("./credentials");
  const PINKPAY_PUBLIC_KEY = process.env.PINKPAY_PUBLIC_KEY || credentials.PINKPAY_PUBLIC_KEY || "pinkpay_live_cuNPaUiSrg1eaPKEQkf6KvVlzfqWQGM6";
  const PINKPAY_SECRET_KEY = process.env.PINKPAY_SECRET_KEY || process.env.PINKPAY_API_KEY || credentials.PINKPAY_SECRET_KEY || "sk_live_qfTv4SoFKCFlzbGuQgkjbGYki0NcIgzM";
  const PINKPAY_BASE = process.env.PINKPAY_API_BASE || "https://api.pinkpay.me/v1";

  let isGatewayPaid = false;
  try {
    const authPair = `${PINKPAY_PUBLIC_KEY}:${PINKPAY_SECRET_KEY}`;
    const basicAuth = "Basic " + Buffer.from(authPair).toString("base64");
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 8000);
    const resp = await fetch(
      `${PINKPAY_BASE}/payment-transaction/${encodeURIComponent(transactionId)}`,
      {
        method: "GET",
        headers: { "accept": "application/json", "authorization": basicAuth },
        signal: ctrl.signal,
      }
    );
    clearTimeout(timeout);
    if (resp.ok) {
      const parsed = await resp.json();
      const tx = parsed.data || parsed;
      const s = (tx.status || "").toUpperCase();
      if (["PAID", "APPROVED", "CONFIRMED", "COMPLETED"].includes(s)) {
        isGatewayPaid = true;
      }
    }
  } catch (err) {
    console.warn("[notify-approved] Falha ao consultar PinkPay:", err.message);
  }

  if (!isGatewayPaid) {
    console.warn("[notify-approved] REJEITADO: Transação não confirmada como paga na PinkPay:", transactionId);
    return jsonResponse(400, {
      success: false,
      error: "Pagamento não confirmado pela gateway PinkPay. Notificação rejeitada.",
      transactionId
    });
  }

  let txData = null;
  try {
    const supabase = getSupabase();
    if (supabase) {
      const { data } = await supabase
        .from("transactions")
        .select("status,customer_name,customer_email,customer_phone,customer_cpf,amount,created_at,utm_source,utm_campaign,utm_medium,utm_content,utm_term")
        .eq("transaction_id", transactionId)
        .single();
      txData = data;

      await supabase
        .from("transactions")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("transaction_id", transactionId);
    }
  } catch (err) {
    console.error("[Supabase Notify Error]", err.message);
  }

  // Notifica UTMify
  try {
    const dataToSend = txData || {
      customer_name: body.customer_name || body.name || null,
      customer_email: body.customer_email || body.email || null,
      customer_phone: body.customer_phone || body.phone || null,
      customer_cpf: body.customer_cpf || body.cpf || null,
      amount: Number(body.amount || 127.30) >= 1000 ? (Number(body.amount) / 100) : Number(body.amount || 127.30),
      utm_source: body.utm_source || body.source || null,
      utm_campaign: body.utm_campaign || body.campaign || null,
      utm_medium: body.utm_medium || body.medium || null,
      utm_content: body.utm_content || body.content || null,
      utm_term: body.utm_term || body.term || null,
    };
    await sendUtmifyPaid(dataToSend, transactionId);
  } catch (err) {
    console.error("[UTMify Notify Error]", err.message);
  }

  return jsonResponse(200, { success: true, transactionId });
};
