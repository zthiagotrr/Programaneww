/**
 * Utilitário para validação e geração de CPF
 */

/**
 * Valida um CPF
 * @param {string} cpf - CPF para validar
 * @returns {boolean} - true se válido
 */
function validarCPF(cpf) {
  if (!cpf) return false;
  
  // Remove caracteres não numéricos
  cpf = cpf.replace(/\D/g, '');
  
  // Verifica se tem 11 dígitos
  if (cpf.length !== 11) return false;
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1+$/.test(cpf)) return false;
  
  // Validação do primeiro dígito verificador
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let resto = 11 - (soma % 11);
  let digito1 = resto >= 10 ? 0 : resto;
  
  if (digito1 !== parseInt(cpf.charAt(9))) return false;
  
  // Validação do segundo dígito verificador
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(cpf.charAt(i)) * (11 - i);
  }
  resto = 11 - (soma % 11);
  let digito2 = resto >= 10 ? 0 : resto;
  
  if (digito2 !== parseInt(cpf.charAt(10))) return false;
  
  return true;
}

/**
 * Gera um CPF válido aleatório
 * @returns {string} - CPF válido com 11 dígitos
 */
function gerarCPF() {
  // Gera 9 dígitos aleatórios
  const random = () => Math.floor(Math.random() * 10);
  const cpfArray = [];
  
  for (let i = 0; i < 9; i++) {
    cpfArray.push(random());
  }
  
  // Calcula primeiro dígito verificador
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += cpfArray[i] * (10 - i);
  }
  let resto = 11 - (soma % 11);
  cpfArray.push(resto >= 10 ? 0 : resto);
  
  // Calcula segundo dígito verificador
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += cpfArray[i] * (11 - i);
  }
  resto = 11 - (soma % 11);
  cpfArray.push(resto >= 10 ? 0 : resto);
  
  return cpfArray.join('');
}

/**
 * Formata CPF com pontos e traço
 * @param {string} cpf - CPF sem formatação
 * @returns {string} - CPF formatado (xxx.xxx.xxx-xx)
 */
function formatarCPF(cpf) {
  cpf = cpf.replace(/\D/g, '');
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

/**
 * Remove formatação do CPF
 * @param {string} cpf - CPF formatado
 * @returns {string} - CPF apenas com números
 */
function limparCPF(cpf) {
  return cpf.replace(/\D/g, '');
}

module.exports = {
  validarCPF,
  gerarCPF,
  formatarCPF,
  limparCPF
};
