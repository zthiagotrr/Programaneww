#!/usr/bin/env node
/**
 * Script para testar as credenciais BSPAY
 * Valida se as credenciais estão corretas
 */

require("dotenv").config({ path: ".env", override: true });

const bspay = require("./functions/lib/bspay");

async function testarCredenciais() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("  🔐 TESTE DE CREDENCIAIS BSPAY");
  console.log("═══════════════════════════════════════════════════════════\n");

  const BSPAY_CLIENT_ID = process.env.BSPAY_CLIENT_ID;
  const BSPAY_CLIENT_SECRET = process.env.BSPAY_CLIENT_SECRET;
  const BSPAY_API_BASE = process.env.BSPAY_API_BASE || "https://api.bspay.co";

  console.log("📋 Credenciais Carregadas:");
  console.log(`  CLIENT_ID: ${BSPAY_CLIENT_ID ? BSPAY_CLIENT_ID.substring(0, 15) + "..." : "❌ NÃO ENCONTRADO"}`);
  console.log(`  CLIENT_SECRET: ${BSPAY_CLIENT_SECRET ? "✓ Presente" : "❌ NÃO ENCONTRADO"}`);
  console.log(`  API BASE: ${BSPAY_API_BASE}\n`);

  if (!BSPAY_CLIENT_ID || !BSPAY_CLIENT_SECRET) {
    console.error("❌ Credenciais não encontradas!");
    process.exit(1);
  }

  console.log("🔑 Tentando obter token OAuth2...\n");

  try {
    const token = await bspay.getAccessToken();
    console.log("✅ TOKEN OBTIDO COM SUCESSO!\n");
    console.log(`  Token (primeiros 30 chars): ${token.substring(0, 30)}...`);
    console.log(`  Tipo: Bearer Token`);
    console.log(`  Status: Válido\n`);

    console.log("═══════════════════════════════════════════════════════════");
    console.log("  ✅ CREDENCIAIS VÁLIDAS!");
    console.log("═══════════════════════════════════════════════════════════\n");

    console.log("🚀 Próximas ações:");
    console.log("  1. Abra http://localhost:3000/example-pix-form.html");
    console.log("  2. Preencha o formulário");
    console.log("  3. Clique em 'Gerar QR Code PIX'");
    console.log("  4. O PIX deve ser gerado no gateway!\n");

    process.exit(0);
  } catch (err) {
    console.error("❌ ERRO AO OBTER TOKEN:\n");
    console.error(`  Mensagem: ${err.message}\n`);

    if (err.message.includes("INVALID_CREDENTIALS")) {
      console.error("⚠️  As credenciais informadas são INVÁLIDAS!");
      console.error("  Verificar:");
      console.error("    1. CLIENT_ID está correto?");
      console.error("    2. CLIENT_SECRET está correto?");
      console.error("    3. Estas credenciais estão ativas no painel BSPAY?");
      console.error("    4. Conta BSPAY tem saldo suficiente?\n");
    }

    console.log("═══════════════════════════════════════════════════════════");
    console.log("  ❌ FALHA NA AUTENTICAÇÃO");
    console.log("═══════════════════════════════════════════════════════════\n");

    process.exit(1);
  }
}

testarCredenciais();
