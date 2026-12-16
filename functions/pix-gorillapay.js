// @ts-nocheck
const { getSupabase } = require("./lib/supabase");

const GORILLAPAY_BASE = process.env.GORILLAPAY_API_BASE || "https://api.gorillapay.tech/api/v1/external";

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
      platform: "GorillaPay",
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
        id: "loja-shopify-br-001",
        name: "SHOPIFY LOJA 03",
        planId: "loja-shopify-br-001",
        planName: "SHOPIFY LOJA 03",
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

function formatCpf(cpf) {
  if (!cpf) return "";
  const c = String(cpf).replace(/\D/g, "");
  return c.length === 11 ? c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : c;
}

function formatPhone(phone) {
  if (!phone) return "";
  const p = String(phone).replace(/\D/g, "");
  if (p.length === 11) return p.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (p.length === 10) return p.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return p;
}

function fmtPhone(phone) {
  if (!phone) return "11999999999";
  return phone.replace(/\D/g, "").slice(0, 11) || "11999999999";
}

function validarCpf(cpf) {
  if (!cpf || typeof cpf !== "string") return false;
  const clean = cpf.replace(/\D/g, "");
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
  const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 9));
  let soma = d.reduce((a, v, i) => a + v * (10 - i), 0), resto = soma % 11;
  d[9] = resto < 2 ? 0 : 11 - resto;
  soma = d.reduce((a, v, i) => a + v * (11 - i), 0); resto = soma % 11;
  d[10] = resto < 2 ? 0 : 11 - resto;
  return d.join("");
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const GORILLAPAY_API_KEY = process.env.GORILLAPAY_API_KEY || "sk_live_0HFS4oYJXYINyrzBghW7Id6gnjOtkqW8";
  const SUPABASE_URL       = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const SUPABASE_KEY       = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log("[PIX-GORILLAPAY] Iniciando. API_KEY existe:", !!GORILLAPAY_API_KEY);

  if (!GORILLAPAY_API_KEY) {
    return jsonResponse(401, {
      success: false,
      error: "Chave da GorillaPay não configurada.",
    });
  }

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

  let body = {};
  try { body = event.body ? JSON.parse(event.body) : {}; } catch { body = {}; }

  // Normaliza amount: aceita reais (71.20) ou centavos (7120)
  const rawAmount = Number(body.amount ?? body.valor ?? body.total ?? 71.20) || 71.20;
  let amountCents, amountReais;
  if (Number.isInteger(rawAmount) && rawAmount >= 1000) {
    amountCents = rawAmount;
    amountReais = rawAmount / 100;
  } else {
    amountReais = rawAmount;
    amountCents = Math.round(rawAmount * 100);
  }

  const randId        = Math.random().toString(36).slice(2, 10);
  const customerName  = (body.nome || body.name || body.customer_name || body.fullName || body.full_name || body.nome_completo || `Cliente ${randId}`).toString().trim();
  const customerEmail = (body.email || body.customer_email || body.mail || `cliente${randId}@gmail.com`).toString().trim();
  const customerPhone = fmtPhone(body.phone || body.customer_phone || body.telefone || body.celular || body.cellphone || body.tel || "11999999999");
  const cpfRaw        = (body.cpf || body.document || body.customer_cpf || body.doc || body.documento || "").toString().replace(/\D/g, "");
  const customerCpf   = (cpfRaw && cpfRaw.length === 11) ? cpfRaw : (validarCpf(cpfRaw) ? cpfRaw : gerarCpfValido());

  const formattedCpf   = formatCpf(customerCpf);
  const formattedPhone = formatPhone(customerPhone);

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
  const externalRef = body.reference || `GORILLAPAY-${Date.now()}-${randId}`;
  const baseDesc    = body.description || "Loja de Flores";
  const fullDesc    = `${baseDesc} - ${customerName} | CPF: ${formattedCpf} | Cel: ${formattedPhone}`;

  const displayName = `${customerName} | CPF: ${formattedCpf} | Cel: ${formattedPhone}`;

  console.log("[PIX-GORILLAPAY] Amount:", amountReais, `(${amountCents} cts) | Cliente: ${displayName}`);

  // ── Payload com todos os dados e complementos para a GorillaPay ──────────
  const gorillapayPayload = {
    amount: amountCents,
    payment_method: "pix",
    customer: {
      name: displayName,
      email: customerEmail,
      document: customerCpf,
      cpf: customerCpf,
      phone: customerPhone,
      cellphone: customerPhone,
      mobile_phone: customerPhone
    },
    description: fullDesc,
    metadata: {
      nome: customerName,
      name: customerName,
      email: customerEmail,
      cpf: customerCpf,
      cpf_formatado: formattedCpf,
      document: customerCpf,
      telefone: customerPhone,
      celular: customerPhone,
      telefone_formatado: formattedPhone,
      phone: customerPhone,
      tracking: utms
    }
  };

  try {
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 30000);

    const headers = {
      "Content-Type": "application/json",
      "X-API-Key": GORILLAPAY_API_KEY,
      "Idempotency-Key": externalRef
    };

    const resp = await fetch(`${GORILLAPAY_BASE}/charges`, {
      method: "POST",
      headers,
      body: JSON.stringify(gorillapayPayload),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await resp.text();
    console.log("[PIX-GORILLAPAY] HTTP:", resp.status, "| Body:", text.substring(0, 300));

    if (!resp.ok) {
      let errMsg = text;
      try {
        const errJson = JSON.parse(text);
        errMsg = errJson?.error?.message || errJson?.error || errJson?.message || errMsg;
      } catch {}
      console.error("[GorillaPay] Erro:", resp.status, errMsg);
      return jsonResponse(resp.status, { success: false, error: errMsg, debug: text });
    }

    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      return jsonResponse(500, { success: false, error: "Resposta inválida da gateway", debug: text.substring(0, 200) });
    }

    // Estrutura de resposta GorillaPay:
    // {
    //   "success": true,
    //   "data": {
    //     "id": "chr_xxx",
    //     "amount": 5000,
    //     "status": "pending",
    //     "payment_method": "pix",
    //     "pix_qr_code": "base64...",
    //     "pix_copy_paste": "00020126...",
    //     "expires_at": "2024-01-01T01:00:00Z"
    //   }
    // }
    const chargeData = parsed.data || parsed;
    const transactionId = String(chargeData.id || chargeData.transactionId || chargeData.charge_id || "");
    const pixCode = chargeData.pix_copy_paste || chargeData.pix_code || chargeData.copy_paste || chargeData.payload || chargeData.brcode || (chargeData.pix_qr_code?.startsWith("000201") ? chargeData.pix_qr_code : null);

    let pixBase64 = null;
    if (chargeData.pix_qr_code && !chargeData.pix_qr_code.startsWith("000201")) {
      pixBase64 = chargeData.pix_qr_code;
      if (!pixBase64.startsWith("data:") && !pixBase64.startsWith("http")) {
        pixBase64 = `data:image/png;base64,${pixBase64}`;
      }
    } else if (chargeData.qr_code_base64) {
      pixBase64 = chargeData.qr_code_base64;
    }

    if (!transactionId) {
      console.error("[GorillaPay] ID não encontrado:", JSON.stringify(parsed).substring(0, 300));
      return jsonResponse(500, { success: false, error: "Gateway não retornou ID da transação", debug: parsed });
    }
    if (!pixCode) {
      console.error("[GorillaPay] PIX code não encontrado:", JSON.stringify(parsed).substring(0, 300));
      return jsonResponse(500, { success: false, error: "Gateway não retornou código PIX", debug: parsed });
    }

    console.log("[PIX-GORILLAPAY] ✅ Gerado com sucesso:", transactionId);

    // ── Supabase ─────────────────────────────────────────────────────────────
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
          gateway: "gorillapay",
          external_ref: externalRef,
          utm_source: utms.utm_source || null,
          utm_campaign: utms.utm_campaign || null,
          utm_medium: utms.utm_medium || null,
          utm_content: utms.utm_content || null,
          utm_term: utms.utm_term || null,
        });
        console.log("[Supabase] ✓", transactionId);
      } catch (err) {
        console.error("[Supabase] Erro:", err.message);
      }
    }

    // ── UTMify ───────────────────────────────────────────────────────────────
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
      qr_code_base64: pixBase64,
      qr_code_image: pixBase64,
      amount: amountReais,
      amount_reais: amountReais,
      amount_cents: amountCents,
      transaction_id: transactionId,
      transactionId,
      deposit_id: transactionId,
      reference: externalRef,
      expires_at: chargeData.expires_at || null,
      status: "pending",
    });

  } catch (err) {
    console.error("[PIX-GORILLAPAY] Erro na requisição:", err.message);
    return jsonResponse(502, { success: false, error: "Falha ao conectar com GorillaPay: " + String(err.message || err) });
  }
};
