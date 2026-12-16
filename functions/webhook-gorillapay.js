// @ts-nocheck
/**
 * Receptor de Webhooks da GorillaPay
 * Eventos: charge.created, charge.approved, charge.failed, charge.refunded, charge.expired, charge.chargeback
 */

const crypto = require("crypto");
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
  const s = (rawStatus || "").toLowerCase();
  if (["approved", "paid", "completed"].includes(s))               return { status: "paid",        paid: true  };
  if (["cancelled", "canceled", "failed", "refused", "rejected"].includes(s)) return { status: "cancelled",   paid: false };
  if (["expired"].includes(s))                                     return { status: "expired",     paid: false };
  if (["refunded", "reversed"].includes(s))                        return { status: "refunded",    paid: false };
  if (["chargeback"].includes(s))                                  return { status: "chargeback",  paid: false };
  return                                                                  { status: "pending",     paid: false };
}

async function sendUtmifyPaid(data, transactionId) {
  const UTMIFY_TOKEN = (process.env.UTMIFY_TOKEN && process.env.UTMIFY_TOKEN !== "your_utmify_token_here")
    ? process.env.UTMIFY_TOKEN
    : "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh";
  if (!UTMIFY_TOKEN) return;

  try {
    const rawAmount       = Number(data.amount || 7120);
    const amountCents     = rawAmount < 1000 ? Math.round(rawAmount * 100) : Math.round(rawAmount);
    const gatewayFeeCents = Math.round(amountCents * 0.02);
    const customer        = data.customer || {};

    const payload = {
      orderId:       String(transactionId),
      platform:      "GorillaPay",
      paymentMethod: "pix",
      status:        "paid",
      createdAt:     data.created_at || new Date().toISOString().replace("T", " ").slice(0, 19),
      approvedDate:  new Date().toISOString().replace("T", " ").slice(0, 19),
      refundedAt:    null,
      customer: {
        name:     customer.name     || null,
        email:    customer.email    || null,
        phone:    customer.phone    || null,
        document: customer.document || null,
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
        utm_source:   data.utm_source   || null,
        utm_campaign: data.utm_campaign || null,
        utm_medium:   data.utm_medium   || null,
        utm_content:  data.utm_content  || null,
        utm_term:     data.utm_term     || null,
        src:          data.src          || null,
        sck:          data.sck          || null,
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
    console.log("[UTMify Webhook GorillaPay] ✓ Status:", resp.status, "for", transactionId, resText);
  } catch (err) {
    console.error("[UTMify Webhook GorillaPay]", err.message);
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Webhook-Signature",
        "Access-Control-Allow-Methods": "POST,OPTIONS",
      },
      body: "",
    };
  }

  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Método não permitido" });
  }

  const rawBody = event.body || "";
  const signature = event.headers?.["x-webhook-signature"] || event.headers?.["X-Webhook-Signature"];
  const secret = process.env.GORILLAPAY_WEBHOOK_SECRET;

  if (secret && signature) {
    const computedSig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    if (computedSig !== signature) {
      console.warn("[GorillaPay Webhook] Assinatura inválida!");
      return jsonResponse(401, { error: "Assinatura inválida" });
    }
  }

  let body = {};
  try {
    body = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
  } catch {
    return jsonResponse(400, { error: "Corpo inválido" });
  }

  console.log("[GorillaPay Webhook] Evento recebido:", body.event || body.type, JSON.stringify(body).slice(0, 300));

  const chargeData = body.data || body;
  const transactionId = String(chargeData.id || chargeData.transactionId || chargeData.charge_id || "");

  if (!transactionId) {
    return jsonResponse(400, { error: "ID da transação não encontrado no webhook" });
  }

  const eventName = (body.event || body.type || "").toLowerCase();
  const rawStatus = (eventName.includes("approved") ? "approved" : (chargeData.status || ""));
  const { status, paid } = mapStatus(rawStatus);

  try {
    const supabase = getSupabase();
    if (paid) {
      const { data: txData } = await supabase
        .from("transactions")
        .select("status,customer_name,customer_email,customer_phone,customer_cpf,amount,created_at,utm_source,utm_campaign,utm_medium,utm_content,utm_term")
        .eq("transaction_id", transactionId)
        .single();

      const alreadyPaid = txData?.status === "paid";
      await supabase
        .from("transactions")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("transaction_id", transactionId);

      if (!alreadyPaid && txData) {
        await sendUtmifyPaid(txData, transactionId);
      }
    } else {
      await supabase
        .from("transactions")
        .update({ status })
        .eq("transaction_id", transactionId);
    }
  } catch (err) {
    console.error("[GorillaPay Webhook Supabase]", err.message);
  }

  return jsonResponse(200, { received: true, transactionId, status });
};
