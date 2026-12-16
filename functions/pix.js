/**
 * ROTA PRINCIPAL PIX - Aponta para ElevaPay (Gateway Atual)
 * Endpoint: POST /api/pix
 */

// Redireciona para o handler do ElevaPay
const { handler } = require("./pix-elevapay");

exports.handler = handler;
