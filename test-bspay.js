require("dotenv").config({ path: ".env" });
const bspay = require("./functions/lib/bspay");

async function runTest() {
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║         TESTE DE INTEGRAÇÃO - GATEWAY BSPAY v2             ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  const clientId = process.env.BSPAY_CLIENT_ID;
  const clientSecret = process.env.BSPAY_CLIENT_SECRET;

  console.log(`📡 URL Base:        ${bspay.BSPAY_API_BASE}`);
  console.log(`🔑 Client ID:       ${clientId || "(não definido)"}`);
  console.log(`🔒 Client Secret:   ${clientSecret ? "****** (configurado)" : "❌ NÃO DEFINIDO"}\n`);

  if (!clientSecret) {
    console.log("⚠️  ATENÇÃO: O BSPAY_CLIENT_SECRET ainda não foi inserido no arquivo .env");
    console.log("   Para autenticar na BSPAY (OAuth2 Bearer Token), ambas as credenciais são obrigatórias:");
    console.log("   1. Abra o arquivo .env");
    console.log("   2. Preencha a linha: BSPAY_CLIENT_SECRET=seu_client_secret_aqui");
    console.log("   3. Rode novamente: node test-bspay.js\n");
    return;
  }

  try {
    // 1. Obter Token OAuth2
    console.log("1️⃣  Solicitando Bearer Token (POST /v2/oauth/token)...");
    const token = await bspay.getAccessToken();
    console.log(`   ✅ Token obtido: ${token.substring(0, 25)}...\n`);

    // 2. Consultar Saldo
    console.log("2️⃣  Consultando Saldo da Conta (GET /v2/account/balance)...");
    const balRes = await bspay.getBalance();
    console.log(`   HTTP Status: ${balRes.status}`);
    console.log(`   Resposta:`, JSON.stringify(balRes.data, null, 2), "\n");

    // 3. Teste de Cashin PIX com telefone
    console.log("3️⃣  Simulando criação de cobrança PIX com telefone (POST /v2/transactions/cashin)...");
    const testPhone = "11987654321";
    const testFormattedPhone = "(11) 98765-4321";
    const cashinRes = await bspay.createCashin({
      amount: 1.00,
      externalId: `TEST-BSPAY-${testPhone}-${Date.now()}`,
      description: `IGAMMING - Tel: ${testFormattedPhone}`,
      postbackUrl: "https://your-site.com/webhook/bspay",
      payer: {
        name: `Teste IGAMMING - ${testFormattedPhone}`,
        document: "11144477735",
        email: "teste@igamming.com",
        phone: testPhone,
        telephone: testPhone,
        cellphone: testPhone
      },
      phone: testPhone
    });

    console.log(`   HTTP Status: ${cashinRes.status}`);
    console.log(`   Resposta:`, JSON.stringify(cashinRes.data, null, 2), "\n");

    if (cashinRes.ok && cashinRes.data?.success !== false) {
      const qrcode = cashinRes.data?.data?.payment_info?.qrcode;
      console.log("✅ PIX gerado com sucesso na BSPAY!");
      if (qrcode) {
        console.log(`   Código Copia e Cola: ${qrcode.substring(0, 50)}...`);
      }
    } else {
      console.log("❌ Falha na geração do PIX:", cashinRes.data);
    }

  } catch (err) {
    console.error("\n❌ ERRO DURANTE O TESTE:");
    console.error(err.message);
    if (err.details) {
      console.error("Detalhes:", JSON.stringify(err.details, null, 2));
    }
  }
}

runTest();
