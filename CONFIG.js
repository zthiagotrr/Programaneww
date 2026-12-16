/**
 * CONFIGURAÇÃO CENTRAL - Valores padronizados
 * Mudar aqui afeta TODO o sistema: frontend, backend, pixels
 */

const CONFIG = {
  // Valor padrão do PIX em REAIS
  DEFAULT_AMOUNT: 127.30,
  UPSELL_AMOUNT: 78.20,
  
  // Detalhamento da taxa
  AMOUNTS: {
    TED: 17.00,      // Taxa banco
    TSA: 21.50,      // Taxa intermediária
    TPE: 88.80,      // Taxa plataforma
    TOTAL: 127.30    // Valor final (será cobrado 127.30)
  },
  
  // Loja / Produto
  STORE_NAME: "IGAMMING",
  PRODUCT_NAME: "IGAMMING",
  
  // Facebook Pixel IDs
  FACEBOOK_PIXELS: [
    "4327697327497010"
  ],
  
  // UTMify
  UTMIFY_PIXEL_ID: "6ad9a75050b585ccb0f3aaf5",

  // BSPAY (Gateway Atual)
  BSPAY_API_BASE: "https://api.bspay.co",

  // PinkPay (Gateway Anterior)
  PINKPAY_API_BASE: "https://api.pinkpay.me/v1",

  // GorillaPay
  GORILLAPAY_API_BASE: "https://api.gorillapay.tech/api/v1/external",
  
  // WinnerPay
  WINNER_API_BASE: "https://api.winnerpayy.com.br/api",

  // Pingupag
  PINGUPAG_API_BASE: "https://app.pingupag.com",
  PINGUPAG_PIX_ENDPOINT: "/gateway/v1/transaction",
  PINGUPAG_QUERY_ENDPOINT: "/gateway/v1/query",
  PINGUPAG_WEBHOOK_PATH: "/webhook/pingupag",

  // ElevaPay (Gateway Atual)
  ELEVAPAY_API_BASE: "https://elevapayments.live/api/v1",
  ELEVAPAY_CLIENT_ID: "thiagopereiradeoliveira_17962707040001739",
  ELEVAPAY_TOKEN: "ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp",

  // Supabase
  SUPABASE_TABLE: "transactions"
};

// Export para Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
