#!/usr/bin/env node

/**
 * Teste das Duas Taxas: Taxa Principal e Upsell
 * Testa geração de PIX com os dois valores
 */

const CONFIG = require('./CONFIG');

console.log('\n╔═══════════════════════════════════════════════════════════════════╗');
console.log('║           🧪 TESTE DAS DUAS TAXAS - CNH PIX                      ║');
console.log('╚═══════════════════════════════════════════════════════════════════╝\n');

console.log('📊 Valores Configurados no Sistema:\n');
console.log(`   💰 Taxa Principal:  R$ ${CONFIG.DEFAULT_AMOUNT.toFixed(2)}`);
console.log(`   💰 Taxa Upsell:     R$ ${CONFIG.UPSELL_AMOUNT.toFixed(2)}`);
console.log('\n' + '─'.repeat(70) + '\n');

// Dados de teste
const testData = {
  cpf: '12345678909', // CPF válido para teste
  nome: 'João da Silva Teste',
  email: 'teste@exemplo.com',
  telefone: '11987654321'
};

console.log('👤 Dados de Teste:\n');
console.log(`   CPF: ${testData.cpf}`);
console.log(`   Nome: ${testData.nome}`);
console.log(`   Email: ${testData.email}`);
console.log(`   Telefone: ${testData.telefone}`);
console.log('\n' + '─'.repeat(70) + '\n');

async function testarTaxa(valor, descricao) {
  console.log(`🧪 TESTANDO: ${descricao} - R$ ${valor.toFixed(2)}\n`);
  
  const payload = {
    cpf: testData.cpf,
    name: testData.nome,
    email: testData.email,
    phone: testData.telefone,
    amount: valor,
    reference: `TEST-${descricao.replace(/\s/g, '-')}-${Date.now()}`,
    description: `Teste ${descricao}`
  };

  console.log('📤 Enviando requisição para: http://localhost:3000/api/pix-elevapay\n');
  
  try {
    const response = await fetch('http://localhost:3000/api/pix-elevapay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log('✅ SUCESSO!\n');
      console.log('📋 Resultado:');
      console.log(`   Transaction ID:  ${data.transaction_id}`);
      console.log(`   Valor:           R$ ${data.amount?.toFixed(2) || valor.toFixed(2)}`);
      console.log(`   Taxa:            R$ ${data.fee?.toFixed(2) || 'N/A'}`);
      console.log(`   Valor Líquido:   R$ ${data.net_amount?.toFixed(2) || 'N/A'}`);
      console.log(`   Status:          ${data.status || 'pending'}`);
      console.log(`   Expira em:       ${data.expires_at || '30 minutos'}`);
      console.log(`   PIX Code:        ${data.pix_code ? data.pix_code.substring(0, 50) + '...' : 'N/A'}`);
      console.log(`   QR Code:         ${data.qr_code ? 'Gerado (base64)' : 'N/A'}`);
      
      return {
        success: true,
        valor: descricao,
        transaction_id: data.transaction_id,
        amount: data.amount || valor
      };
    } else {
      console.log('❌ ERRO!\n');
      console.log(`   Mensagem: ${data.error || data.message || 'Erro desconhecido'}`);
      console.log(`   Status HTTP: ${response.status}`);
      
      if (data.hint) {
        console.log(`   Dica: ${data.hint}`);
      }
      
      return {
        success: false,
        valor: descricao,
        error: data.error || data.message
      };
    }
  } catch (error) {
    console.log('❌ ERRO DE CONEXÃO!\n');
    console.log(`   Erro: ${error.message}`);
    console.log('   Verifique se o servidor está rodando: npm start');
    
    return {
      success: false,
      valor: descricao,
      error: error.message
    };
  }
}

async function executarTestes() {
  const resultados = [];

  // Teste 1: Taxa Principal (R$ 127,30)
  console.log('═'.repeat(70));
  console.log('  TESTE 1: TAXA PRINCIPAL');
  console.log('═'.repeat(70) + '\n');
  
  const resultado1 = await testarTaxa(CONFIG.DEFAULT_AMOUNT, 'Taxa Principal');
  resultados.push(resultado1);
  
  console.log('\n' + '─'.repeat(70) + '\n');
  await new Promise(resolve => setTimeout(resolve, 2000)); // Aguarda 2s entre testes

  // Teste 2: Taxa Upsell (R$ 78,20)
  console.log('═'.repeat(70));
  console.log('  TESTE 2: TAXA UPSELL');
  console.log('═'.repeat(70) + '\n');
  
  const resultado2 = await testarTaxa(CONFIG.UPSELL_AMOUNT, 'Taxa Upsell');
  resultados.push(resultado2);
  
  console.log('\n' + '═'.repeat(70));
  console.log('  RESUMO DOS TESTES');
  console.log('═'.repeat(70) + '\n');

  resultados.forEach((resultado, index) => {
    const status = resultado.success ? '✅' : '❌';
    console.log(`${status} Teste ${index + 1}: ${resultado.valor}`);
    
    if (resultado.success) {
      console.log(`   Transaction ID: ${resultado.transaction_id}`);
      console.log(`   Valor: R$ ${resultado.amount.toFixed(2)}`);
    } else {
      console.log(`   Erro: ${resultado.error}`);
    }
    console.log('');
  });

  const aprovados = resultados.filter(r => r.success).length;
  const total = resultados.length;

  console.log('─'.repeat(70));
  console.log(`\n📊 RESULTADO FINAL: ${aprovados}/${total} testes aprovados\n`);

  if (aprovados === total) {
    console.log('🎉 TODOS OS TESTES PASSARAM!\n');
    console.log('✅ Taxa Principal (R$ 127,30) - FUNCIONANDO');
    console.log('✅ Taxa Upsell (R$ 78,20) - FUNCIONANDO\n');
    console.log('Sistema pronto para gerar PIX com ambos os valores!\n');
  } else {
    console.log('⚠️ ALGUNS TESTES FALHARAM\n');
    console.log('Verifique os erros acima e corrija antes de usar em produção.\n');
  }

  console.log('═'.repeat(70) + '\n');
}

// Executar testes
executarTestes().catch(error => {
  console.error('\n❌ Erro fatal ao executar testes:', error.message);
  process.exit(1);
});
