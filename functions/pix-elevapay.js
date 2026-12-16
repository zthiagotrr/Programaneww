/**
 * ELEVAPAY - Gateway de Pagamento PIX
 * Endpoint: POST /api/pix-elevapay
 */

const CONFIG = require('../CONFIG');
const { validarCPF } = require('../utils/cpf-validator');

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Handle preflight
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
    const body = JSON.parse(event.body || '{}');
    
    // Aceita tanto português quanto inglês e diferentes formatos de campo
    const cpf = body.cpf || body.customer_cpf || body.document;
    const name = body.name || body.nome || body.customer_name;
    const email = body.email || body.customer_email;
    const phone = body.phone || body.telefone || body.customer_phone || body.celular || body.cellphone;
    const amount = body.amount || body.valor;
    const reference = body.reference || body.referencia;
    const description = body.description || body.descricao;

    // Log para debug
    console.log('[ElevaPay] Dados recebidos:', {
      cpf: cpf ? cpf.substring(0, 3) + '***' : 'ausente',
      name: name || 'ausente',
      email: email || 'ausente',
      phone: phone || 'ausente'
    });

    // Validações
    if (!cpf || !name || !email) {
      console.error('[ElevaPay] Validação falhou - campos ausentes');
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'CPF, nome e email são obrigatórios'
        })
      };
    }

    // Validar CPF
    const cpfLimpo = cpf.replace(/\D/g, '');
    if (!validarCPF(cpfLimpo)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'CPF inválido. Por favor, verifique o número digitado.',
          hint: 'O CPF deve ter 11 dígitos e ser válido por dígito verificador'
        })
      };
    }

    // Valor padrão ou customizado
    const finalAmount = amount || CONFIG.DEFAULT_AMOUNT;

    // Preparar dados para ElevaPay
    const elevapayData = {
      amount: parseFloat(finalAmount),
      payer_name: name,
      payer_email: email,
      payer_cpf: cpf.replace(/\D/g, ''),
      payer_phone: phone ? phone.replace(/\D/g, '') : undefined,
      description: description || `Taxa CNH - ${CONFIG.STORE_NAME}`,
      reference: reference || `CNH-${Date.now()}`,
      settlement: 'brl'
    };

    // Adicionar webhook_url apenas se estiver em produção ou configurado
    const webhookUrl = process.env.ELEVAPAY_WEBHOOK_URL;
    if (webhookUrl && webhookUrl.startsWith('https://')) {
      elevapayData.webhook_url = webhookUrl;
    }
    // Em desenvolvimento local, não envia webhook_url

    console.log('[ElevaPay] Criando cobrança PIX:', {
      amount: elevapayData.amount,
      reference: elevapayData.reference,
      cpf: cpf.substring(0, 3) + '***'
    });

    // Credenciais ElevaPay
    const clientId = process.env.ELEVAPAY_CLIENT_ID || process.env.ELEVA_CLIENT_ID || 'thiagopereiradeoliveira_17962707040001739';
    const token = process.env.ELEVAPAY_TOKEN || process.env.ELEVA_TOKEN || 'ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp';

    // Fazer requisição para ElevaPay
    const response = await fetch('https://elevapayments.live/api/v1/payments/pix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Client-Id': clientId,
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(elevapayData)
    });

    const responseText = await response.text();
    console.log('[ElevaPay] Response status:', response.status);
    console.log('[ElevaPay] Response body:', responseText);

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
          error: 'Resposta inválida da API ElevaPay',
          details: responseText
        })
      };
    }

    if (!response.ok) {
      console.error('[ElevaPay] Erro na API:', data);
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          success: false,
          error: data.message || data.error || 'Erro ao criar cobrança PIX',
          details: data
        })
      };
    }

    // Extrair informações do PIX
    // A API ElevaPay retorna os dados dentro de data.data
    const pixData = data.data || data;
    const pixCode = pixData.pix_code || pixData.qr_code || pixData.brcode || pixData.emv || pixData.pix_key;
    const transactionId = pixData.transaction_uuid || data.id || pixData.id || pixData.transaction_id || pixData.payment_id;
    const qrCodeUrl = pixData.qr_code_base64 || pixData.qr_code_url || pixData.qrcode_url;

    if (!pixCode) {
      console.error('[ElevaPay] PIX code não encontrado na resposta:', data);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'PIX code não retornado pela API',
          details: data
        })
      };
    }

    console.log('[ElevaPay] ✅ Cobrança criada com sucesso:', transactionId);

    // Salvar no Supabase se disponível
    if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
      try {
        const { createClient } = require('@supabase/supabase-js');
        const supabase = createClient(
          process.env.SUPABASE_URL,
          process.env.SUPABASE_KEY
        );

        await supabase.from(CONFIG.SUPABASE_TABLE).insert([{
          transaction_id: transactionId,
          gateway: 'elevapay',
          cpf: cpf.replace(/\D/g, ''),
          name: name,
          email: email,
          phone: phone,
          amount: finalAmount,
          status: 'pending',
          pix_code: pixCode,
          reference: elevapayData.reference,
          created_at: new Date().toISOString(),
          raw_response: data
        }]);

        console.log('[ElevaPay] ✅ Transação salva no Supabase');
      } catch (dbError) {
        console.error('[ElevaPay] Erro ao salvar no Supabase:', dbError);
        // Não falha a requisição se o DB falhar
      }
    }

    // Resposta de sucesso
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        transaction_id: transactionId,
        pix_code: pixCode,
        qr_code_url: qrCodeUrl,
        qr_code_base64: qrCodeUrl,
        amount: finalAmount,
        amount_reais: finalAmount,
        amount_net: pixData.amount_net,
        fee: pixData.fee,
        status: pixData.status || 'pending',
        gateway: 'elevapay',
        reference: elevapayData.reference,
        expires_at: pixData.expires_at || pixData.expiration,
        expires_in_seconds: pixData.expires_in_seconds,
        raw_response: data
      })
    };

  } catch (error) {
    console.error('[ElevaPay] Erro fatal:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Erro interno ao processar pagamento',
        message: error.message
      })
    };
  }
};
