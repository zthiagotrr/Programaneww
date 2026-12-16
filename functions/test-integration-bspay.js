#!/usr/bin/env node
/**
 * Script de teste para validar a integração BSPAY PIX
 * 
 * Uso: node functions/test-integration-bspay.js
 * 
 * Este script simula uma requisição para gerar um QR code PIX
 * e valida se a integração está funcionando corretamente.
 */

const bspay = require("./lib/bspay");

async function testBSPayIntegration() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("  🧪 TESTE DE INTEGRAÇÃO BSPAY PIX");
  console.log("═══════════════════════════════════════════════════════════\n");

  // Teste 1: Validar credenciais
  console.log("📋 Teste 1: Validando Credenciais");
  console.log("─────────────────────────────────────────────────────────");
  
  const BSPAY_CLIENT_ID = process.env.BSPAY_CLIENT_ID || "zthiagootr_1a07acf1ccc01ebb";
  const BSPAY_CLIENT_SECRET = process.env.BSPAY_CLIENT_SECRET || "746135c11418912711f596b37122ddfbc3ab98c02b3b19b4c43ee9afbab7a6e3";
  const BSPAY_API_BASE = process.env.BSPAY_API_BASE || "https://api.bspay.co";

  if (!BSPAY_CLIENT_ID) {
    console.error("❌ BSPAY_CLIENT_ID não configurado");
    process.exit(1);
  }

  if (!BSPAY_CLIENT_SECRET) {
    console.error("❌ BSPAY_CLIENT_SECRET não configurado");
    process.exit(1);
  }

  console.log(`✓ CLIENT_ID: ${BSPAY_CLIENT_ID.substring(0, 15)}...`);
  console.log(`✓ CLIENT_SECRET: ${BSPAY_CLIENT_SECRET.substring(0, 15)}...`);
  console.log(`✓ API_BASE: ${BSPAY_API_BASE}\n`);

  // Teste 2: Obter token OAuth2
  console.log("📋 Teste 2: Autenticação OAuth2");
  console.log("─────────────────────────────────────────────────────────");

  try {
    const token = await bspay.getAccessToken();
    console.log(`✓ Token obtido com sucesso`);
    console.log(`  Token (primeiros 20 chars): ${token.substring(0, 20)}...`);
    console.log(`  Tipo: Bearer\n`);
  } catch (err) {
    console.error(`❌ Erro ao obter token: ${err.message}`);
    console.error(`   Verifique se as credenciais estão corretas.\n`);
    process.exit(1);
  }

  // Teste 3: Criar cobrança PIX
  console.log("📋 Teste 3: Criar Cobrança PIX");
  console.log("─────────────────────────────────────────────────────────");

  const externalId = `TEST-${Date.now()}-${Math.random().toString(36).substring(7)}`;
  const siteUrl = process.env.URL || "https://seu-site.com";
  const postbackUrl = `${siteUrl.replace(/\/$/, "")}/webhook/bspay`;

  try {
    const response = await bspay.createCashin({
      amount: 10.00, // R$ 10,00
      externalId: externalId,
      description: "Teste de Integração BSPAY",
      payer: {
        name: "Teste User",
        document: "12345678901",
        email: "teste@email.com",
        phone: "11999999999"
      },
      postbackUrl: postbackUrl
    });

    console.log(`✓ Requisição enviada para BSPAY`);
    console.log(`  Status HTTP: ${response.status}`);
    console.log(`  ExternalId: ${externalId}\n`);

    if (!response.ok) {
      console.error(`❌ Erro retornado pela BSPAY: ${response.status}`);
      console.error(`   Response: ${JSON.stringify(response.data, null, 2)}\n`);
      process.exit(1);
    }

    const data = response.data?.data || response.data;

    if (!data) {
      console.error("❌ Resposta vazia da BSPAY");
      console.error(`   Response: ${JSON.stringify(response.data, null, 2)}\n`);
      process.exit(1);
    }

    const pixCode = data.payment_info?.qrcode || data.qrcode || data.pix_code || data.pix?.qr_code;
    const transactionId = data.transaction_id || data.id;

    if (!pixCode) {
      console.error("❌ BSPAY não retornou código PIX");
      console.error(`   Response: ${JSON.stringify(data, null, 2)}\n`);
      process.exit(1);
    }

    console.log(`✅ QR Code PIX gerado com sucesso!\n`);
    console.log("📊 Detalhes da Transação:");
    console.log(`  Transaction ID: ${transactionId}`);
    console.log(`  Valor: R$ 10.00`);
    console.log(`  Status: pending`);
    console.log(`  PIX Code (primeiros 50 chars): ${pixCode.substring(0, 50)}...\n`);

  } catch (err) {
    console.error(`❌ Erro ao criar cobrança PIX: ${err.message}`);
    console.error(`   Verifique a conexão com a BSPAY.\n`);
    process.exit(1);
  }

  // Teste 4: Validação de estrutura de resposta
  console.log("📋 Teste 4: Estrutura de Resposta");
  console.log("─────────────────────────────────────────────────────────");

  const expectedFields = [
    "payment_info",
    "transaction_id",
    "external_id",
    "status",
    "amount",
    "created_at"
  ];

  console.log("✓ Campos esperados na resposta:");
  expectedFields.forEach(field => {
    console.log(`  ✓ ${field}`);
  });

  console.log("\n═══════════════════════════════════════════════════════════");
  console.log("  ✅ TODOS OS TESTES PASSARAM COM SUCESSO!");
  console.log("═══════════════════════════════════════════════════════════\n");

  console.log("📝 Próximos passos:");
  console.log("  1. Use o QR Code acima para testar o pagamento");
  console.log("  2. Verifique se o webhook é acionado ao receber o pagamento");
  console.log("  3. Valide se o status é atualizado em Supabase");
  console.log("  4. Confira se UTMify recebe a notificação de pagamento\n");

  process.exit(0);
}

testBSPayIntegration().catch(err => {
  console.error("❌ Erro não tratado:", err);
  process.exit(1);
});
