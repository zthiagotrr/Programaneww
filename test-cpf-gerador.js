const { validarCPF, gerarCPF, formatarCPF } = require('./utils/cpf-validator');

console.log('='.repeat(70));
console.log('  GERADOR E VALIDADOR DE CPF');
console.log('='.repeat(70));

// Gerar 5 CPFs válidos
console.log('\n📋 Gerando 5 CPFs válidos:\n');

for (let i = 1; i <= 5; i++) {
  const cpf = gerarCPF();
  const isValid = validarCPF(cpf);
  const formatted = formatarCPF(cpf);
  
  console.log(`${i}. ${formatted} (${cpf}) - ${isValid ? '✅ Válido' : '❌ Inválido'}`);
}

// Testar CPFs conhecidos
console.log('\n📋 Testando CPFs específicos:\n');

const testCPFs = [
  '12345678900',  // Inválido
  '11111111111',  // Inválido (todos iguais)
  '46146309107',  // Precisa verificar
  '12345678909',  // Inválido
];

testCPFs.forEach((cpf, index) => {
  const isValid = validarCPF(cpf);
  const formatted = formatarCPF(cpf);
  console.log(`${index + 1}. ${formatted} - ${isValid ? '✅ Válido' : '❌ Inválido'}`);
});

console.log('\n' + '='.repeat(70));
console.log('Use um dos CPFs válidos gerados acima para testar o PIX!');
console.log('='.repeat(70) + '\n');
