#!/usr/bin/env node
/**
 * Teste direto de geração de PIX com suas credenciais
 */

require("dotenv").config({ path: ".env", override: true });
const bspay = require("./functions/lib/bspay");

async function testarPixDireto() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("  🧪 TESTE DIRETO DE GERAÇÃO DE PIX");
  console.log("═══════════════════════════════════════════════════════════\n");

  try {
    console.log("📝 Parâmetros:");
    console.log("  Valor: R$ 10.00");
    console.log("  CPF: 12345678901");
    console.log("  Nome: Teste User");
    console.log("  Email: teste@example.com");
    console.log("  Telefone: 11999999999\n");

    console.log("🔄 Gerando PIX no BSPAY...\n");

    const response = await bspay.createCashin({
      amount: 10.00,
      externalId: `TEST-${Date.now()}`,
      description: "Teste PIX - Integração",
      payer: {
        name: "Teste User",
        document: "12345678901",
        email: "teste@example.com",
        phone: "11999999999"
      },
      postbackUrl: "https://seu-site.com/webhook/bspay"
    });

    console.log(`Status HTTP: ${response.status}`);
    console.log(`OK: ${response.ok}\n`);

    if (!response.ok) {
      console.error("❌ ERRO:");
      console.error(JSON.stringify(response.data, null, 2));
      process.exit(1);
    }

    const data = response.data?.data || response.data;
    const pixCode = data.payment_info?.qrcode || data.qrcode;
    const transactionId = data.transaction_id || data.id;

    console.log("✅ PIX GERADO COM SUCESSO!\n");
    console.log("📊 Detalhes da Transação:");
    console.log(`  Transaction ID: ${transactionId}`);
    console.log(`  Status: ${data.status || "pending"}`);
    console.log(`  Valor: R$ ${data.amount || "10.00"}\n`);

    console.log("📱 Código PIX (QR Code):");
    console.log(`  ${pixCode}\n`);

    console.log("═══════════════════════════════════════════════════════════");
    console.log("  ✅ TUDO FUNCIONANDO!");
    console.log("═══════════════════════════════════════════════════════════\n");

    console.log("🎉 Próximas ações:");
    console.log("  1. Abra http://localhost:3000/example-pix-form.html");
    console.log("  2. Preencha o formulário");
    console.log("  3. Clique em 'Gerar QR Code PIX'");
    console.log("  4. O código PIX será gerado e exibido na tela!\n");

    process.exit(0);
  } catch (err) {
    console.error("❌ ERRO:\n");
    console.error(`  ${err.message}\n`);
    console.error("Stack:", err.stack);
    process.exit(1);
  }
}

testarPixDireto();
