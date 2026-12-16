// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

const PINKPAY_BASE = process.env.PINKPAY_API_BASE || "https://api.pinkpay.me/v1";

const utmifyCache = new Map();
const CACHE_TTL   = 60000;

async function sendUtmify(transactionId, status, customer, amountCents, createdAt, utms) {
  const UTMIFY_TOKEN = (process.env.UTMIFY_TOKEN && process.env.UTMIFY_TOKEN !== "your_utmify_token_here")
    ? process.env.UTMIFY_TOKEN
    : "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh";
  if (!UTMIFY_TOKEN) return;
  if (utmifyCache.has(transactionId)) return;
  utmifyCache.set(transactionId, true);
  const tClean = setTimeout(() => utmifyCache.delete(transactionId), CACHE_TTL);
  if (tClean && typeof tClean.unref === "function") tClean.unref();
  try {
    const gatewayFeeCents = Math.round(amountCents * 0.02);
    const payload = {
      orderId: String(transactionId),
      platform: "PinkPay",
      paymentMethod: "pix",
      status,
      createdAt: createdAt || new Date().toISOString().replace("T", " ").slice(0, 19),
      approvedDate: status === "paid" ? new Date().toISOString().replace("T", " ").slice(0, 19) : null,
      refundedAt: null,
      customer: {
        name: customer.name || "Cliente",
        email: customer.email || "cliente@email.com",
        phone: customer.phone || "11999999999",
        document: customer.cpf || null,
        country: "BR",
        ip: customer.ip || "177.0.0.1"
      },
      products: [{
        id: "loja-flores-001",
        name: "Loja de Flores",
        planId: "loja-flores-001",
        planName: "Loja de Flores",
        quantity: 1,
        priceInCents: amountCents
      }],
      trackingParameters: {
        src: utms?.src || null,
        sck: utms?.sck || null,
        utm_source: utms?.utm_source || null,
        utm_campaign: utms?.utm_campaign || null,
        utm_medium: utms?.utm_medium || null,
        utm_content: utms?.utm_content || null,
        utm_term: utms?.utm_term || null
      },
      commission: {
        totalPriceInCents: amountCents,
        gatewayFeeInCents: gatewayFeeCents,
        userCommissionInCents: amountCents - gatewayFeeCents,
        currency: "BRL"
      },
      isTest: false
    };
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 4000);
    const resp = await fetch("https://api.utmify.com.br/api-credentials/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-token": UTMIFY_TOKEN },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    clearTimeout(tid);
    const resText = await resp.text();
    console.log("[UTMify] ✓ Status:", resp.status, "for", transactionId, resText);
  } catch (err) {
    console.error("[UTMify] Erro:", err.message);
  }
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
    },
    body: JSON.stringify(body)
  };
}

function fmtPhone(phone) {
  if (!phone) return "5511999999999";
  const digits = phone.toString().replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  if (digits.length >= 10) return "55" + digits;
  return "5511999999999";
}

function validarCpf(cpf) {
  if (!cpf || typeof cpf !== 'string') return false;
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false;
  let soma = 0, resto;
  for (let i = 1; i <= 9; i++) soma += parseInt(clean.substring(i - 1, i)) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(clean.substring(9, 10))) return false;
  soma = 0;
  for (let i = 1; i <= 10; i++) soma += parseInt(clean.substring(i - 1, i)) * (12 - i);
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(clean.substring(10, 11))) return false;
  return true;
}

function gerarCpfValido() {
  const d = Array.from({length: 9}, () => Math.floor(Math.random() * 9));
  let soma = d.reduce((a, v, i) => a + v * (10 - i), 0), resto = soma % 11;
  d[9] = resto < 2 ? 0 : 11 - resto;
  soma = d.reduce((a, v, i) => a + v * (11 - i), 0); resto = soma % 11;
  d[10] = resto < 2 ? 0 : 11 - resto;
  return d.join("");
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const credentials = require("./credentials");
  const PINKPAY_PUBLIC_KEY = process.env.PINKPAY_PUBLIC_KEY || credentials.PINKPAY_PUBLIC_KEY || "pinkpay_live_cuNPaUiSrg1eaPKEQkf6KvVlzfqWQGM6";
  const PINKPAY_SECRET_KEY = process.env.PINKPAY_SECRET_KEY || process.env.PINKPAY_API_KEY || credentials.PINKPAY_SECRET_KEY || "sk_live_qfTv4SoFKCFlzbGuQgkjbGYki0NcIgzM";
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || credentials.SUPABASE_URL;
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || credentials.SUPABASE_SERVICE_ROLE_KEY;

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
      },
      body: ""
    };
  }

  if (!PINKPAY_SECRET_KEY) {
    return jsonResponse(500, {
      success: false,
      error: "Credenciais da gateway não configuradas",
      debug: "PINKPAY_SECRET_KEY não encontrada"
    });
  }

  let body = {};
  try {
    body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
  } catch {
    body = {};
  }

  // Normaliza amount: aceita reais (127.30) ou centavos (12730)
  const rawAmount = Number(body.amount ?? body.valor ?? body.total ?? 127.30) || 127.30;
  let amountCents, amountReais;
  if (Number.isInteger(rawAmount) && rawAmount >= 1000) {
    amountCents = rawAmount;
    amountReais = rawAmount / 100;
  } else {
    amountReais = rawAmount;
    amountCents = Math.round(rawAmount * 100);
  }

  const randId        = Math.random().toString(36).slice(2, 10);
  const customerName  = (body.nome || body.name || body.customer_name || `Cliente ${randId}`).toString().trim();
  const customerEmail = (body.email || body.customer_email || `cliente${randId}@gmail.com`).toString().trim();
  const customerPhone = fmtPhone(body.phone || body.customer_phone || "11999999999");
  const cpfRaw        = (body.cpf || body.document || body.customer_cpf || "").toString().replace(/\D/g, "");
  const customerCpf   = validarCpf(cpfRaw) ? cpfRaw : gerarCpfValido();

  const rawUtm = body.utm || body.utms || body.trackingParameters || body.tracking || body.utmData || body || {};
  const utms = {
    utm_source:   rawUtm.utm_source   || rawUtm.source   || body.utm_source   || body.source   || null,
    utm_campaign: rawUtm.utm_campaign || rawUtm.campaign || body.utm_campaign || body.campaign || null,
    utm_medium:   rawUtm.utm_medium   || rawUtm.medium   || body.utm_medium   || body.medium   || null,
    utm_content:  rawUtm.utm_content  || rawUtm.content  || body.utm_content  || body.content  || null,
    utm_term:     rawUtm.utm_term     || rawUtm.term     || body.utm_term     || body.term     || null,
    src:          rawUtm.src          || body.src        || null,
    sck:          rawUtm.sck          || body.sck        || null,
  };

  const externalRef = body.reference || `PINKPAY-${Date.now()}-${randId}`;
  const siteUrl = process.env.URL || "https://your-site.com";
  const postbackUrl = `${siteUrl.replace(/\/$/, "")}/webhook/pinkpay`;

  const pinkpayPayload = {
    payment_method: "pix",
    amount: amountCents,
    customer: {
      name: customerName,
      email: customerEmail,
      document: {
        type: "cpf",
        number: customerCpf
      },
      phone: customerPhone
    },
    items: [
      {
        title: "Loja de Flores",
        unit_price: amountCents,
        quantity: 1,
        tangible: false,
        external_ref: externalRef
      }
    ],
    pix: {
      expires_in_days: 1
    },
    postback_url: postbackUrl,
    metadata: {
      provider_name: "API Pix",
      external_ref: externalRef,
      utm_source: utms.utm_source || null,
      utm_campaign: utms.utm_campaign || null,
      utm_medium: utms.utm_medium || null,
      utm_content: utms.utm_content || null,
      utm_term: utms.utm_term || null,
      src: utms.src || null,
      sck: utms.sck || null
    },
    ip: (event.headers && (event.headers["x-forwarded-for"] || event.headers["client-ip"])) || "177.0.0.1"
  };

  // Autenticação Basic com {PUBLIC_KEY}:{SECRET_KEY}
  const authPair = PINKPAY_PUBLIC_KEY ? `${PINKPAY_PUBLIC_KEY}:${PINKPAY_SECRET_KEY}` : `${PINKPAY_SECRET_KEY}:${PINKPAY_SECRET_KEY}`;
  const basicAuth = "Basic " + Buffer.from(authPair).toString("base64");

  console.log(`[PIX-PINKPAY] Criando PIX: ${amountReais} (${amountCents} cts) | CPF: ${customerCpf}`);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const resp = await fetch(`${PINKPAY_BASE}/payment-transaction/create`, {
      method: "POST",
      headers: {
        "accept": "application/json",
        "content-type": "application/json",
        "authorization": basicAuth
      },
      body: JSON.stringify(pinkpayPayload),
      signal: controller.signal
    });
    clearTimeout(timeout);

    const text = await resp.text();
    console.log("[PIX-PINKPAY] HTTP:", resp.status, "| Resposta:", text.substring(0, 300));

    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      return jsonResponse(500, {
        success: false,
        error: "Resposta inválida da PinkPay",
        debug: text.substring(0, 200)
      });
    }

    if (!resp.ok || parsed.success === false) {
      const errMsg = parsed.error || parsed.message || (parsed.error_messages && parsed.error_messages.join(", ")) || "Erro ao gerar PIX na PinkPay";
      console.error("[PIX-PINKPAY] Erro retornado:", resp.status, errMsg);
      return jsonResponse(resp.status || 400, {
        success: false,
        error: errMsg,
        debug: parsed
      });
    }

    const data = parsed.data || parsed;
    const transactionId = String(data.id || data.transaction_id || "");
    const pixCode = data.pix?.qr_code || data.qr_code || data.pix_code || "";

    if (!transactionId) {
      return jsonResponse(500, {
        success: false,
        error: "Gateway não retornou ID da transação",
        debug: parsed
      });
    }

    if (!pixCode) {
      return jsonResponse(500, {
        success: false,
        error: "Gateway não retornou código PIX",
        debug: parsed
      });
    }

    console.log("[PIX-PINKPAY] ✅ Gerado com sucesso:", transactionId);

    // Salva no Supabase se configurado
    if (SUPABASE_URL && SUPABASE_KEY) {
      try {
        const supabase = getSupabase();
        await supabase.from("transactions").insert({
          transaction_id: transactionId,
          amount: amountReais,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_cpf: customerCpf,
          customer_phone: customerPhone,
          status: "pending",
          brcode: pixCode,
          gateway: "pinkpay",
          external_ref: externalRef,
          utm_source: utms.utm_source || null,
          utm_campaign: utms.utm_campaign || null,
          utm_medium: utms.utm_medium || null,
          utm_content: utms.utm_content || null,
          utm_term: utms.utm_term || null,
        });
        console.log("[Supabase] ✓ Inserido:", transactionId);
      } catch (err) {
        console.error("[Supabase] Erro:", err.message);
      }
    }

    // UTMify
    sendUtmify(transactionId, "waiting_payment",
      { name: customerName, email: customerEmail, phone: customerPhone, cpf: customerCpf },
      amountCents, new Date().toISOString().replace("T", " ").slice(0, 19), utms
    ).catch(() => {});

    return jsonResponse(200, {
      success: true,
      pixCode,
      pix_code: pixCode,
      brcode: pixCode,
      payload: pixCode,
      qr_code: pixCode,
      amount: amountReais,
      amount_reais: amountReais,
      amount_cents: amountCents,
      transaction_id: transactionId,
      transactionId,
      deposit_id: transactionId,
      reference: externalRef,
      expires_at: data.pix?.expiration_date || null,
      status: "pending"
    });

  } catch (err) {
    console.error("[PIX-PINKPAY] Erro na requisição:", err.message);
    return jsonResponse(502, {
      success: false,
      error: "Falha ao conectar com PinkPay: " + String(err.message || err)
    });
  }
};
