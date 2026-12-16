/**
 * Teste Completo da Integração ElevaPay
 * Execute: node test-elevapay-completo.js
 */

require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env', override: false });

const CONFIG = require('./CONFIG');

// Cores para console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(70));
  log(`  ${title}`, 'cyan');
  console.log('='.repeat(70) + '\n');
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Teste 1: Verificar Configuração
async function testeConfiguracao() {
  logSection('TESTE 1: Verificação de Configuração');
  
  const clientId = process.env.ELEVAPAY_CLIENT_ID || CONFIG.ELEVAPAY_CLIENT_ID;
  const token = process.env.ELEVAPAY_TOKEN || CONFIG.ELEVAPAY_TOKEN;
  
  if (!clientId) {
    log('❌ ERRO: ELEVAPAY_CLIENT_ID não configurado', 'red');
    return false;
  }
  
  if (!token) {
    log('❌ ERRO: ELEVAPAY_TOKEN não configurado', 'red');
    return false;
  }
  
  log(`✅ Client ID: ${clientId.substring(0, 20)}***`, 'green');
  log(`✅ Token: ${token.substring(0, 15)}***`, 'green');
  log('✅ Configuração encontrada', 'green');
  
  return { clientId, token };
}

// Teste 2: Testar Conexão com API
async function testeConexao(credentials) {
  logSection('TESTE 2: Conexão com API ElevaPay');
  
  try {
    const response = await fetch('http://localhost:3000/api/test-elevapay');
    const data = await response.json();
    
    if (data.success) {
      log('✅ Conexão estabelecida com sucesso!', 'green');
      log(`✅ Status da API: ${data.api_status}`, 'green');
      return true;
    } else {
      log('❌ Falha na conexão:', 'red');
      log(`   ${data.message || data.error}`, 'yellow');
      return false;
    }
  } catch (error) {
    log('❌ Erro ao conectar com servidor local:', 'red');
    log(`   ${error.message}`, 'yellow');
    log('   Certifique-se de que o servidor está rodando (npm start)', 'yellow');
    return false;
  }
}

// Teste 3: Criar Cobrança PIX
async function testeCriarPix() {
  logSection('TESTE 3: Criar Cobrança PIX');
  
  const testData = {
    cpf: '46146309107', // CPF válido para teste
    name: 'Teste Automatizado',
    email: 'teste.automatizado@example.com',
    phone: '11999999999',
    amount: 1.00, // R$ 1,00 para teste
    description: 'Teste automatizado de integração',
    reference: `TEST-AUTO-${Date.now()}`
  };
  
  log('📤 Enviando requisição para criar PIX...', 'blue');
  log(`   CPF: ${testData.cpf}`, 'blue');
  log(`   Valor: R$ ${testData.amount.toFixed(2)}`, 'blue');
  log(`   Referência: ${testData.reference}`, 'blue');
  
  try {
    const response = await fetch('http://localhost:3000/api/pix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      log('\n✅ Cobrança PIX criada com sucesso!', 'green');
      log(`✅ Transaction ID: ${data.transaction_id}`, 'green');
      log(`✅ Status: ${data.status}`, 'green');
      log(`✅ Valor: R$ ${data.amount}`, 'green');
      
      if (data.pix_code) {
        log(`✅ PIX Code (Copia e Cola): ${data.pix_code.substring(0, 50)}...`, 'green');
      }
      
      if (data.qr_code_url) {
        log(`✅ QR Code URL: ${data.qr_code_url}`, 'green');
      }
      
      return data.transaction_id;
    } else {
      log('\n❌ Falha ao criar cobrança:', 'red');
      log(`   ${data.error || data.message}`, 'yellow');
      if (data.details) {
        log(`   Detalhes: ${JSON.stringify(data.details, null, 2)}`, 'yellow');
      }
      return null;
    }
  } catch (error) {
    log('\n❌ Erro na requisição:', 'red');
    log(`   ${error.message}`, 'yellow');
    return null;
  }
}

// Teste 4: Verificar Status do Pagamento
async function testeVerificarPagamento(transactionId) {
  logSection('TESTE 4: Verificar Status do Pagamento');
  
  if (!transactionId) {
    log('⚠️  Pulando teste - Transaction ID não disponível', 'yellow');
    return false;
  }
  
  log(`📤 Consultando pagamento: ${transactionId}`, 'blue');
  
  try {
    const response = await fetch(
      `http://localhost:3000/api/check-payment?transaction_id=${transactionId}`
    );
    
    const data = await response.json();
    
    if (data.success) {
      log('\n✅ Consulta realizada com sucesso!', 'green');
      log(`✅ Transaction ID: ${data.transaction_id}`, 'green');
      log(`✅ Status: ${data.status}`, 'green');
      log(`✅ Pago: ${data.paid ? 'Sim' : 'Não'}`, data.paid ? 'green' : 'yellow');
      log(`✅ Valor: R$ ${data.amount}`, 'green');
      
      return true;
    } else {
      log('\n❌ Falha ao consultar pagamento:', 'red');
      log(`   ${data.error || data.message}`, 'yellow');
      return false;
    }
  } catch (error) {
    log('\n❌ Erro na consulta:', 'red');
    log(`   ${error.message}`, 'yellow');
    return false;
  }
}

// Teste 5: Validações de Dados
async function testeValidacoes() {
  logSection('TESTE 5: Validações de Dados');
  
  // Teste com CPF inválido
  log('📤 Testando validação de CPF inválido...', 'blue');
  
  try {
    const response = await fetch('http://localhost:3000/api/pix', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cpf: '11111111111', // CPF inválido
        name: 'Teste',
        email: 'teste@example.com',
        amount: 1.00
      })
    });
    
    const data = await response.json();
    
    if (!data.success && (data.error || data.message)) {
      log('✅ Validação de CPF funcionando corretamente', 'green');
    } else {
      log('⚠️  Validação de CPF pode não estar funcionando', 'yellow');
    }
  } catch (error) {
    log('❌ Erro no teste de validação', 'red');
  }
  
  await sleep(1000);
  
  // Teste sem campos obrigatórios
  log('\n📤 Testando validação de campos obrigatórios...', 'blue');
  
  try {
    const response = await fetch('http://localhost:3000/api/pix', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cpf: '12345678900'
        // Faltando name e email
      })
    });
    
    const data = await response.json();
    
    if (!data.success) {
      log('✅ Validação de campos obrigatórios funcionando', 'green');
    } else {
      log('⚠️  Validação pode não estar funcionando', 'yellow');
    }
  } catch (error) {
    log('❌ Erro no teste de validação', 'red');
  }
  
  return true;
}

// Teste 6: Comparação com outros gateways
async function testeCompatibilidade() {
  logSection('TESTE 6: Compatibilidade com Outros Gateways');
  
  // Verificar se BSPAY ainda funciona
  log('📤 Testando endpoint BSPAY (alternativo)...', 'blue');
  
  try {
    const response = await fetch('http://localhost:3000/api/test-bspay');
    const data = await response.json();
    
    if (data) {
      log('✅ BSPAY ainda disponível como alternativa', 'green');
    }
  } catch (error) {
    log('⚠️  BSPAY pode não estar disponível', 'yellow');
  }
  
  await sleep(500);
  
  // Verificar rota padrão
  log('\n📤 Verificando rota padrão /api/pix...', 'blue');
  log('   (deve usar ElevaPay)', 'blue');
  
  try {
    const response = await fetch('http://localhost:3000/api/pix', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cpf: '46146309107',
        name: 'Teste Padrão',
        email: 'teste@example.com',
        amount: 0.01
      })
    });
    
    const data = await response.json();
    
    if (data.gateway === 'elevapay') {
      log('✅ Rota padrão usando ElevaPay corretamente', 'green');
    } else {
      log(`⚠️  Rota padrão usando ${data.gateway || 'gateway desconhecido'}`, 'yellow');
    }
  } catch (error) {
    log('❌ Erro ao testar rota padrão', 'red');
  }
  
  return true;
}

// Executar todos os testes
async function executarTodosTestes() {
  console.clear();
  
  log('╔════════════════════════════════════════════════════════════════╗', 'cyan');
  log('║                                                                ║', 'cyan');
  log('║          TESTE AUTOMATIZADO - INTEGRAÇÃO ELEVAPAY              ║', 'cyan');
  log('║                                                                ║', 'cyan');
  log('╚════════════════════════════════════════════════════════════════╝', 'cyan');
  
  const startTime = Date.now();
  
  // Teste 1: Configuração
  const credentials = await testeConfiguracao();
  if (!credentials) {
    log('\n❌ Teste abortado - configuração inválida', 'red');
    return;
  }
  
  await sleep(1000);
  
  // Teste 2: Conexão
  const conexaoOk = await testeConexao(credentials);
  if (!conexaoOk) {
    log('\n❌ Teste abortado - servidor não acessível', 'red');
    log('   Execute: npm start', 'yellow');
    return;
  }
  
  await sleep(1000);
  
  // Teste 3: Criar PIX
  const transactionId = await testeCriarPix();
  
  await sleep(2000);
  
  // Teste 4: Verificar Pagamento
  if (transactionId) {
    await testeVerificarPagamento(transactionId);
  }
  
  await sleep(1000);
  
  // Teste 5: Validações
  await testeValidacoes();
  
  await sleep(1000);
  
  // Teste 6: Compatibilidade
  await testeCompatibilidade();
  
  // Resumo Final
  const endTime = Date.now();
  const duration = ((endTime - startTime) / 1000).toFixed(2);
  
  logSection('RESUMO DOS TESTES');
  
  log(`⏱️  Tempo total: ${duration}s`, 'cyan');
  log(`✅ Testes concluídos!`, 'green');
  
  if (transactionId) {
    log(`\n📋 Transaction ID gerado: ${transactionId}`, 'cyan');
    log(`   Use este ID para testes de pagamento`, 'cyan');
  }
  
  log('\n📚 Próximos passos:', 'yellow');
  log('   1. Faça um pagamento de teste usando o QR Code', 'yellow');
  log('   2. Verifique se o webhook recebe a notificação', 'yellow');
  log('   3. Configure em produção quando estiver pronto', 'yellow');
  
  console.log('\n');
}

// Executar
executarTodosTestes().catch(error => {
  console.error('\n❌ Erro fatal:', error);
  process.exit(1);
});
