/**
 * ELEVAPAY - Webhook para notificações de pagamento
 * Endpoint: POST /webhook/elevapay
 */

const CONFIG = require('../CONFIG');

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    console.log('[ElevaPay Webhook] Recebendo notificação...');
    console.log('[ElevaPay Webhook] Headers:', event.headers);
    console.log('[ElevaPay Webhook] Body:', event.body);

    const data = JSON.parse(event.body || '{}');

    // Extrair informações do webhook
    const transactionId = data.id || data.transaction_id || data.payment_id;
    const status = data.status || data.state;
    const amount = data.amount;
    const paidAt = data.paid_at || data.updated_at;

    if (!transactionId) {
      console.error('[ElevaPay Webhook] Transaction ID não encontrado');
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Transaction ID not found' })
      };
    }

    console.log('[ElevaPay Webhook] Transaction:', transactionId, 'Status:', status);

    // Verificar se é um pagamento aprovado
    const isPaid = status === 'paid' || status === 'completed' || status === 'approved';

    // Atualizar no Supabase
    if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
      try {
        const { createClient } = require('@supabase/supabase-js');
        const supabase = createClient(
          process.env.SUPABASE_URL,
          process.env.SUPABASE_KEY
        );

        const updateData = {
          status: isPaid ? 'paid' : status,
          updated_at: new Date().toISOString()
        };

        if (isPaid) {
          updateData.paid_at = paidAt || new Date().toISOString();
        }

        const { error } = await supabase
          .from(CONFIG.SUPABASE_TABLE)
          .update(updateData)
          .eq('transaction_id', transactionId)
          .eq('gateway', 'elevapay');

        if (error) {
          console.error('[ElevaPay Webhook] Erro ao atualizar Supabase:', error);
        } else {
          console.log('[ElevaPay Webhook] ✅ Supabase atualizado');
        }

        // Se pago, buscar dados completos para notificar
        if (isPaid) {
          const { data: transaction } = await supabase
            .from(CONFIG.SUPABASE_TABLE)
            .select('*')
            .eq('transaction_id', transactionId)
            .eq('gateway', 'elevapay')
            .single();

          if (transaction) {
            console.log('[ElevaPay Webhook] ✅ Pagamento confirmado:', {
              transaction_id: transactionId,
              amount: amount,
              cpf: transaction.cpf
            });

            // Aqui você pode adicionar notificações adicionais
            // Por exemplo, enviar email, SMS, etc.
          }
        }

      } catch (dbError) {
        console.error('[ElevaPay Webhook] Erro no banco:', dbError);
      }
    }

    // Responder ao webhook
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Webhook processado',
        transaction_id: transactionId,
        status: status
      })
    };

  } catch (error) {
    console.error('[ElevaPay Webhook] Erro:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Erro ao processar webhook',
        message: error.message
      })
    };
  }
};
