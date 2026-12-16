/**
 * ELEVAPAY - Verificar Status do Pagamento PIX
 * Endpoint: GET /api/check-payment-elevapay?transaction_id=xxx
 */

const CONFIG = require('../CONFIG');

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const params = event.queryStringParameters || {};
    const transactionId = params.transaction_id || params.id;

    if (!transactionId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'transaction_id é obrigatório'
        })
      };
    }

    console.log('[ElevaPay] Verificando pagamento:', transactionId);

    // Credenciais
    const clientId = process.env.ELEVAPAY_CLIENT_ID || 'thiagopereiradeoliveira_17962707040001739';
    const token = process.env.ELEVAPAY_TOKEN || 'ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp';

    // Consultar status no ElevaPay
    const response = await fetch(
      `https://elevapayments.live/api/v1/payments/${transactionId}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Client-Id': clientId,
          'Authorization': `Bearer ${token}`
        }
      }
    );

    const responseText = await response.text();
    console.log('[ElevaPay] Check response status:', response.status);
    console.log('[ElevaPay] Check response body:', responseText);

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('[ElevaPay] Erro ao parsear resposta:', e);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Resposta inválida da API',
          details: responseText
        })
      };
    }

    if (!response.ok) {
      console.error('[ElevaPay] Erro ao consultar:', data);
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          success: false,
          error: data.message || data.error || 'Erro ao consultar pagamento',
          details: data
        })
      };
    }

    // Mapear status da ElevaPay para padrão
    const status = data.status || data.state;
    let mappedStatus = 'pending';
    let paid = false;

    if (status === 'paid' || status === 'completed' || status === 'approved') {
      mappedStatus = 'paid';
      paid = true;
    } else if (status === 'pending' || status === 'waiting') {
      mappedStatus = 'pending';
    } else if (status === 'cancelled' || status === 'canceled' || status === 'expired') {
      mappedStatus = 'cancelled';
    } else if (status === 'failed' || status === 'rejected') {
      mappedStatus = 'failed';
    }

    console.log('[ElevaPay] Status:', status, '→', mappedStatus);

    // Atualizar no Supabase se pago
    if (paid && process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
      try {
        const { createClient } = require('@supabase/supabase-js');
        const supabase = createClient(
          process.env.SUPABASE_URL,
          process.env.SUPABASE_KEY
        );

        await supabase
          .from(CONFIG.SUPABASE_TABLE)
          .update({
            status: 'paid',
            paid_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('transaction_id', transactionId)
          .eq('gateway', 'elevapay');

        console.log('[ElevaPay] ✅ Status atualizado no Supabase');
      } catch (dbError) {
        console.error('[ElevaPay] Erro ao atualizar Supabase:', dbError);
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        transaction_id: transactionId,
        status: mappedStatus,
        paid: paid,
        amount: data.amount,
        amount_net: data.amount_net,
        gateway: 'elevapay',
        paid_at: data.paid_at,
        created_at: data.created_at,
        raw_response: data
      })
    };

  } catch (error) {
    console.error('[ElevaPay] Erro ao verificar pagamento:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Erro ao verificar status do pagamento',
        message: error.message
      })
    };
  }
};
