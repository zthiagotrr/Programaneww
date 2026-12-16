// @ts-nocheck
const { getSupabase } = require("./lib/supabase");
const bspay = require("./lib/bspay");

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
      platform: "BSPAY",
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
        id: "igamming-001",
        name: "IGAMMING",
        planId: "igamming-001",
        planName: "IGAMMING",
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
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, external_id",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
    },
    body: JSON.stringify(body)
  };
}

function fmtPhone(phone) {
  if (!phone) return "";
  const digits = phone.toString().replace(/\D/g, "");
  if (digits.length >= 10 && digits.length <= 11) return digits;
  if (digits.startsWith("55") && digits.length >= 12) return digits.slice(2);
  return digits;
}

function formatPhoneDisplay(phone) {
  if (!phone) return "";
  const d = phone.toString().replace(/\D/g, "");
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  if (d.length === 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return d;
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
  const BSPAY_CLIENT_ID = process.env.BSPAY_CLIENT_ID || credentials.BSPAY_CLIENT_ID || "zthiagootr_4459161866355734";
  const BSPAY_CLIENT_SECRET = process.env.BSPAY_CLIENT_SECRET || credentials.BSPAY_CLIENT_SECRET;
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || credentials.SUPABASE_URL;
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || credentials.SUPABASE_SERVICE_ROLE_KEY;

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, external_id",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
      },
      body: ""
    };
  }

  if (!BSPAY_CLIENT_ID) {
    return jsonResponse(500, {
      success: false,
      error: "BSPAY_CLIENT_ID não configurado.",
      debug: "Informe as credenciais da BSPAY no arquivo .env"
    });
  }

  if (!BSPAY_CLIENT_SECRET) {
    return jsonResponse(500, {
      success: false,
      error: "BSPAY_CLIENT_SECRET não configurado.",
      debug: "Adicione o Client Secret da BSPAY no arquivo .env para gerar o token Bearer."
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
  const rawPhone      = body.phone || body.customer_phone || body.telefone || body.celular || body.cellphone || body.tel || body.payer_phone || (body.payer && (body.payer.phone || body.payer.telefone || body.payer.celular)) || "";
  const customerPhone = fmtPhone(rawPhone) || "11999999999";
  const formattedPhone = formatPhoneDisplay(customerPhone);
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

  const baseDesc = (body.description || body.product_name || "IGAMMING").toString().trim();

  // Para garantir que o telefone apareça claramente no painel da BSPAY:
  // 1. Descrição (visível na primeira linha do card 'Operação' no painel BSPAY)
  const bspayDescription = formattedPhone
    ? `${baseDesc} - Tel: ${formattedPhone}`
    : baseDesc;

  // 2. Gerado por (visível na linha 'Gerado por' no card 'Operação' do painel BSPAY)
  const bspayPayerName = formattedPhone
    ? `${customerName} - ${formattedPhone}`
    : customerName;

  // 3. ID Externo (visível em 'ID Externo' e 'Autenticação' no painel BSPAY)
  const externalId = body.reference || body.external_id || (
    customerPhone && customerPhone !== "11999999999"
      ? `BSPAY-${customerPhone}-${Date.now()}-${randId}`
      : `BSPAY-${Date.now()}-${randId}`
  );

  let siteUrl = process.env.URL || "https://your-site.com";
  
  // Se for localhost, não pode ser usado como postbackUrl na BSPAY (não aceita)
  // Mas ainda permite testar o resto da funcionalidade
  if (siteUrl.includes("localhost") || siteUrl.includes("127.0.0.1")) {
    // Use um domínio de exemplo para evitar erro
    siteUrl = "https://seu-site.com";
  }
  
  const postbackUrl = `${siteUrl.replace(/\/$/, "")}/webhook/bspay`;

  console.log(`[PIX-BSPAY] Criando PIX: R$ ${amountReais} | CPF: ${customerCpf} | Tel: ${customerPhone} | ExternalId: ${externalId}`);

  try {
    const cashinRes = await bspay.createCashin({
      amount: amountReais,
      externalId,
      description: bspayDescription,
      payer: {
        name: bspayPayerName,
        document: customerCpf,
        email: customerEmail,
        phone: customerPhone,
        telephone: customerPhone,
        cellphone: customerPhone
      },
      phone: customerPhone,
      postbackUrl,
      split: body.split || undefined
    });

    const parsed = cashinRes.data || {};
    console.log("[PIX-BSPAY] HTTP:", cashinRes.status, "| Resposta:", JSON.stringify(parsed).substring(0, 300));

    if (!cashinRes.ok || parsed.success === false) {
      const errMsg = parsed.error?.message || parsed.message || "Erro ao gerar PIX na BSPAY";
      const errCode = parsed.error?.code || "BSPAY_ERROR";
      console.error("[PIX-BSPAY] Erro retornado:", cashinRes.status, errCode, errMsg);
      return jsonResponse(cashinRes.status || 400, {
        success: false,
        error: errMsg,
        code: errCode,
        debug: parsed
      });
    }

    const data = parsed.data || parsed;
    const transactionId = String(data.transaction_id || data.id || externalId);
    const pixCode = data.payment_info?.qrcode || data.qrcode || data.pix_code || data.pix?.qr_code || "";
    const expiresAt = data.payment_info?.expires_at || null;

    if (!pixCode) {
      console.error("[PIX-BSPAY] Gateway não retornou código PIX:", parsed);
      return jsonResponse(500, {
        success: false,
        error: "Gateway não retornou código PIX (payment_info.qrcode)",
        debug: parsed
      });
    }

    console.log("[PIX-BSPAY] ✅ Gerado com sucesso:", transactionId);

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
          gateway: "bspay",
          external_ref: externalId,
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

    // Notifica UTMify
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
      reference: externalId,
      external_id: externalId,
      expires_at: expiresAt,
      status: "pending"
    });

  } catch (err) {
    console.error("[PIX-BSPAY] Erro na requisição:", err.message);
    return jsonResponse(502, {
      success: false,
      error: "Falha ao conectar com BSPAY: " + String(err.message || err),
      debug: err.details || null
    });
  }
};
