// @ts-nocheck
const bspay = require("./lib/bspay");

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
    body: JSON.stringify(body, null, 2),
  };
}

exports.handler = async (event) => {
  try { require("dotenv").config({ path: ".env", override: true }); } catch (_) {}
  const credentials = require("./credentials");
  const BSPAY_CLIENT_ID = process.env.BSPAY_CLIENT_ID || credentials.BSPAY_CLIENT_ID;
  const BSPAY_CLIENT_SECRET = process.env.BSPAY_CLIENT_SECRET || credentials.BSPAY_CLIENT_SECRET;

  const diagnostics = {
    bspay_api_base: bspay.BSPAY_API_BASE,
    client_id_configured: Boolean(BSPAY_CLIENT_ID),
    client_id: BSPAY_CLIENT_ID ? `${BSPAY_CLIENT_ID.substring(0, 10)}...` : null,
    client_secret_configured: Boolean(BSPAY_CLIENT_SECRET),
  };

  if (!BSPAY_CLIENT_ID || !BSPAY_CLIENT_SECRET) {
    return jsonResponse(400, {
      success: false,
      error: "Credenciais da BSPAY incompletas",
      message: !BSPAY_CLIENT_SECRET 
        ? "BSPAY_CLIENT_SECRET está ausente. Adicione no .env para autenticar." 
        : "BSPAY_CLIENT_ID está ausente.",
      diagnostics
    });
  }

  try {
    // 1. Testa autenticação OAuth2
    console.log("[TEST-BSPAY] Testando obtenção de token OAuth2...");
    const token = await bspay.getAccessToken();
    diagnostics.token_obtained = Boolean(token);

    // 2. Testa consulta de saldo / conta
    console.log("[TEST-BSPAY] Testando consulta de saldo...");
    const balanceRes = await bspay.getBalance();
    diagnostics.balance_status = balanceRes.status;
    diagnostics.balance_response = balanceRes.data;

    return jsonResponse(200, {
      success: true,
      message: "Conexão com BSPAY API v2 realizada com sucesso!",
      diagnostics
    });
  } catch (err) {
    console.error("[TEST-BSPAY] Erro no teste:", err.message);
    return jsonResponse(502, {
      success: false,
      error: "Falha na comunicação com BSPAY",
      message: err.message,
      code: err.code || null,
      details: err.details || null,
      diagnostics
    });
  }
};
