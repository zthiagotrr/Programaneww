/**
 * TESTE RÁPIDO - ElevaPay com dados reais
 */

console.log('\n🧪 TESTE ELEVAPAY - GERAÇÃO DE PIX\n');

async function testar() {
  const dados = {
    // Dados que o frontend envia (formato atual)
    customer_name: "João Silva",
    customer_email: "joao.silva@email.com",
    customer_cpf: "12345678901",
    customer_phone: "11999887766",
    amount: 127.30
  };

  console.log('📤 Enviando dados:');
  console.log(JSON.stringify(dados, null, 2));
  console.log('\n');

  try {
    // Se estiver rodando local server
    const response = await fetch('http://localhost:3000/api/pix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });

    const resultado = await response.json();
    
    console.log(`\n📊 Status: ${response.status}`);
    console.log('\n📦 Resposta:');
    console.log(JSON.stringify(resultado, null, 2));

    if (resultado.success) {
      console.log('\n✅ PIX GERADO COM SUCESSO!');
      console.log(`💰 Valor: R$ ${resultado.amount}`);
      console.log(`🔑 Transaction ID: ${resultado.transaction_id}`);
      console.log(`📱 Código PIX: ${resultado.pix_code.substring(0, 50)}...`);
    } else {
      console.log('\n❌ ERRO:');
      console.log(resultado.error);
      if (resultado.details) {
        console.log('\n📋 Detalhes:');
        console.log(JSON.stringify(resultado.details, null, 2));
      }
    }

  } catch (error) {
    console.error('\n❌ ERRO NA REQUISIÇÃO:');
    console.error(error.message);
    console.log('\n💡 Dica: Certifique-se de que o servidor local está rodando:');
    console.log('   node local-server.js');
  }
}

testar();
