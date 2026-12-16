#!/usr/bin/env node

/**
 * Script de Verificação Pré-Deploy
 * Verifica se tudo está pronto para produção
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 VERIFICAÇÃO PRÉ-DEPLOY\n');

const checks = {
  passed: [],
  failed: [],
  warnings: []
};

// 1. Verificar arquivos essenciais
console.log('📁 Verificando arquivos essenciais...');
const essentialFiles = [
  'package.json',
  'netlify.toml',
  'CONFIG.js',
  'index.html',
  'test-interface.html',
  'local-server.js',
  'functions/pix-elevapay.js',
  'functions/check-payment-elevapay.js',
  'functions/webhook-elevapay.js',
  'functions/test-elevapay-api.js'
];

essentialFiles.forEach(file => {
  if (fs.existsSync(file)) {
    checks.passed.push(`✅ ${file} existe`);
  } else {
    checks.failed.push(`❌ ${file} NÃO ENCONTRADO`);
  }
});

// 2. Verificar package.json
console.log('\n📦 Verificando package.json...');
try {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  if (pkg.scripts && pkg.scripts.build) {
    checks.passed.push('✅ Script de build configurado');
  } else {
    checks.failed.push('❌ Script de build NÃO configurado');
  }
  
  if (pkg.scripts && pkg.scripts.start) {
    checks.passed.push('✅ Script de start configurado');
  } else {
    checks.warnings.push('⚠️ Script de start não configurado (opcional)');
  }
  
  const requiredDeps = ['express', 'cors', 'axios'];
  requiredDeps.forEach(dep => {
    if (pkg.dependencies && pkg.dependencies[dep]) {
      checks.passed.push(`✅ Dependência ${dep} presente`);
    } else {
      checks.warnings.push(`⚠️ Dependência ${dep} não encontrada`);
    }
  });
} catch (error) {
  checks.failed.push('❌ Erro ao ler package.json: ' + error.message);
}

// 3. Verificar netlify.toml
console.log('\n⚙️ Verificando netlify.toml...');
try {
  const netlifyConfig = fs.readFileSync('netlify.toml', 'utf8');
  
  if (netlifyConfig.includes('publish = "dist"')) {
    checks.passed.push('✅ Publish directory configurado');
  } else {
    checks.failed.push('❌ Publish directory NÃO configurado');
  }
  
  if (netlifyConfig.includes('functions = "functions"')) {
    checks.passed.push('✅ Functions directory configurado');
  } else {
    checks.failed.push('❌ Functions directory NÃO configurado');
  }
  
  if (netlifyConfig.includes('[[redirects]]')) {
    checks.passed.push('✅ Redirects configurados');
  } else {
    checks.warnings.push('⚠️ Redirects não configurados');
  }
} catch (error) {
  checks.failed.push('❌ Erro ao ler netlify.toml: ' + error.message);
}

// 4. Verificar CONFIG.js (ElevaPay)
console.log('\n🔑 Verificando credenciais ElevaPay...');
try {
  const configContent = fs.readFileSync('CONFIG.js', 'utf8');
  
  if (configContent.includes('ELEVAPAY_CLIENT_ID')) {
    checks.passed.push('✅ ELEVAPAY_CLIENT_ID presente no CONFIG.js');
  } else {
    checks.failed.push('❌ ELEVAPAY_CLIENT_ID NÃO encontrado');
  }
  
  if (configContent.includes('ELEVAPAY_TOKEN')) {
    checks.passed.push('✅ ELEVAPAY_TOKEN presente no CONFIG.js');
  } else {
    checks.failed.push('❌ ELEVAPAY_TOKEN NÃO encontrado');
  }
  
  if (configContent.includes('thiagopereiradeoliveira_17962707040001739')) {
    checks.passed.push('✅ Client ID correto configurado');
  } else {
    checks.warnings.push('⚠️ Verifique se o Client ID está correto');
  }
} catch (error) {
  checks.failed.push('❌ Erro ao ler CONFIG.js: ' + error.message);
}

// 5. Verificar funções Netlify
console.log('\n⚡ Verificando Netlify Functions...');
const functionsDir = 'functions';
if (fs.existsSync(functionsDir)) {
  const functions = fs.readdirSync(functionsDir).filter(f => f.endsWith('.js'));
  if (functions.length > 0) {
    checks.passed.push(`✅ ${functions.length} funções encontradas`);
    functions.forEach(func => {
      checks.passed.push(`  → ${func}`);
    });
  } else {
    checks.failed.push('❌ Nenhuma função encontrada em /functions');
  }
} else {
  checks.failed.push('❌ Diretório /functions não existe');
}

// 6. Verificar estrutura dist (se existir)
console.log('\n📂 Verificando estrutura dist...');
if (fs.existsSync('dist')) {
  const distFiles = fs.readdirSync('dist');
  if (distFiles.includes('index.html')) {
    checks.passed.push('✅ index.html presente em /dist');
  } else {
    checks.warnings.push('⚠️ index.html não encontrado em /dist (será criado no build)');
  }
} else {
  checks.warnings.push('⚠️ Diretório /dist não existe (será criado no build)');
}

// 7. Verificar utils/cpf-validator.js
console.log('\n🔢 Verificando validador de CPF...');
if (fs.existsSync('utils/cpf-validator.js')) {
  checks.passed.push('✅ Validador de CPF presente');
} else {
  checks.warnings.push('⚠️ Validador de CPF não encontrado (opcional)');
}

// 8. Verificar documentação
console.log('\n📚 Verificando documentação...');
const docs = [
  'README.md',
  'DEPLOY-NETLIFY-PASSO-A-PASSO.md',
  'ELEVAPAY-INTEGRATION.md',
  'DEPLOY-FINAL.md'
];

docs.forEach(doc => {
  if (fs.existsSync(doc)) {
    checks.passed.push(`✅ ${doc} presente`);
  } else {
    checks.warnings.push(`⚠️ ${doc} não encontrado`);
  }
});

// Resultado Final
console.log('\n' + '='.repeat(60));
console.log('📊 RESULTADO DA VERIFICAÇÃO\n');

console.log(`✅ APROVADO: ${checks.passed.length} verificações`);
checks.passed.forEach(msg => console.log('  ' + msg));

if (checks.warnings.length > 0) {
  console.log(`\n⚠️ AVISOS: ${checks.warnings.length} itens`);
  checks.warnings.forEach(msg => console.log('  ' + msg));
}

if (checks.failed.length > 0) {
  console.log(`\n❌ FALHOU: ${checks.failed.length} verificações`);
  checks.failed.forEach(msg => console.log('  ' + msg));
  console.log('\n❌ SISTEMA NÃO ESTÁ PRONTO PARA DEPLOY');
  console.log('Por favor, corrija os erros acima antes de fazer o deploy.\n');
  process.exit(1);
} else {
  console.log('\n' + '='.repeat(60));
  console.log('🎉 SISTEMA PRONTO PARA DEPLOY!\n');
  console.log('Próximos passos:');
  console.log('1. Acesse: https://app.netlify.com');
  console.log('2. Clique em "Add new site" → "Import an existing project"');
  console.log('3. Conecte o repositório: guiempresa23-jpg/telathnovo1');
  console.log('4. Configure as variáveis de ambiente:');
  console.log('   - ELEVAPAY_CLIENT_ID=thiagopereiradeoliveira_17962707040001739');
  console.log('   - ELEVAPAY_TOKEN=ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp');
  console.log('   - NODE_ENV=production');
  console.log('5. Clique em "Deploy site"\n');
  console.log('📖 Guia completo: DEPLOY-FINAL.md\n');
  console.log('='.repeat(60) + '\n');
  process.exit(0);
}
