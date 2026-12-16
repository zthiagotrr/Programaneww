/**
 * DEBUG - Mostra exatamente o que está sendo enviado
 */

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Debug - dados recebidos',
        received_data: body,
        fields_check: {
          cpf: body.cpf || 'AUSENTE',
          name: body.name || 'AUSENTE',
          nome: body.nome || 'AUSENTE',
          email: body.email || 'AUSENTE',
          phone: body.phone || 'AUSENTE',
          telefone: body.telefone || 'AUSENTE',
          amount: body.amount || 'AUSENTE',
          valor: body.valor || 'AUSENTE'
        }
      }, null, 2)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message,
        raw_body: event.body
      })
    };
  }
};
