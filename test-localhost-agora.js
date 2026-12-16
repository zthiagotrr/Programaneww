#!/usr/bin/env node

console.log('\n🧪 TESTE LOCALHOST - GERAÇÃO DE PIX\n');
console.log('Servidor: http://localhost:3000');
console.log('Endpoint: /api/pix-elevapay\n');

async function testar() {
  const payload = {
    cpf: '12345678909',
    name: 'João da Silva',
    email: 'teste@exemplo.com',
    phone: '11987654321',
    amount: 127.30
  };

  console.log('📤 Enviando dados:');
  console.log(JSON.stringify(payload, null, 2));
  console.log('');

  try {
    const response = await fetch('http://localhost:3000/api/pix-elevapay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log(`📥 Status HTTP: ${response.status}`);
    
    const data = await response.json();
    console.log('\n📋 Resposta completa:');
    console.log(JSON.stringify(data, null, 2));

    if (response.ok && data.success) {
      console.log('\n✅ PIX GERADO COM SUCESSO!\n');
      console.log(`Transaction ID: ${data.transaction_id}`);
      console.log(`Valor: R$ ${data.amount || 127.30}`);
      console.log(`Status: ${data.status}`);
      console.log(`PIX Code: ${data.pix_code ? data.pix_code.substring(0, 50) + '...' : 'N/A'}`);
      console.log(`QR Code: ${data.qr_code ? 'Gerado' : 'Não gerado'}`);
    } else {
      console.log('\n❌ ERRO AO GERAR PIX\n');
      console.log(`Erro: ${data.error || data.message}`);
      if (data.hint) console.log(`Dica: ${data.hint}`);
    }
  } catch (error) {
    console.log('\n❌ ERRO DE CONEXÃO\n');
    console.log(`Erro: ${error.message}`);
    console.log('\n⚠️ Verifique se o servidor está rodando:');
    console.log('   npm start');
  }
}

testar();
