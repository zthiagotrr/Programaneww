/**
 * ELEVAPAY - Testar conexão com API
 * Endpoint: GET /api/test-elevapay
 */

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  try {
    const clientId = process.env.ELEVAPAY_CLIENT_ID || 'thiagopereiradeoliveira_17962707040001739';
    const token = process.env.ELEVAPAY_TOKEN || 'ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp';

    console.log('[ElevaPay Test] Testando conexão...');
    console.log('[ElevaPay Test] Client ID:', clientId.substring(0, 10) + '***');
    console.log('[ElevaPay Test] Token:', token.substring(0, 10) + '***');

    // Teste simples de conexão (usar dados válidos)
    const testData = {
      amount: 1.00, // R$ 1,00 para teste
      payer_name: 'Teste Conexão API',
      payer_email: 'teste.conexao@example.com',
      payer_cpf: '46146309107', // CPF válido para teste
      payer_phone: '11999999999',
      description: 'Teste de conexão API ElevaPay',
      reference: `TEST-${Date.now()}`
    };

    const response = await fetch('https://elevapayments.live/api/v1/payments/pix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Client-Id': clientId,
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(testData)
    });

    const responseText = await response.text();
    console.log('[ElevaPay Test] Status:', response.status);
    console.log('[ElevaPay Test] Response:', responseText);

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: false,
          message: 'Erro ao parsear resposta da API',
          status: response.status,
          response: responseText,
          credentials: {
            client_id: clientId,
            token_prefix: token.substring(0, 10) + '***',
            configured: !!(clientId && token)
          }
        })
      };
    }

    if (!response.ok) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: false,
          message: 'API retornou erro',
          status: response.status,
          error: data.message || data.error || 'Erro desconhecido',
          details: data,
          credentials: {
            client_id: clientId,
            token_prefix: token.substring(0, 10) + '***',
            configured: !!(clientId && token)
          }
        })
      };
    }

    // Se chegou aqui, a API está respondendo corretamente
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: '✅ Conexão com ElevaPay estabelecida com sucesso!',
        api_status: 'online',
        test_transaction_id: data.id || data.transaction_id,
        credentials: {
          client_id: clientId,
          token_prefix: token.substring(0, 10) + '***',
          configured: !!(clientId && token)
        },
        endpoints: {
          create_pix: 'POST /api/pix-elevapay',
          check_payment: 'GET /api/check-payment-elevapay?transaction_id=xxx',
          webhook: 'POST /webhook/elevapay'
        },
        test_response: {
          transaction_id: data.id || data.transaction_id,
          status: data.status,
          amount: data.amount
        }
      })
    };

  } catch (error) {
    console.error('[ElevaPay Test] Erro:', error);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: false,
        message: 'Erro ao testar conexão',
        error: error.message,
        credentials: {
          configured: !!(process.env.ELEVAPAY_CLIENT_ID && process.env.ELEVAPAY_TOKEN)
        }
      })
    };
  }
};
