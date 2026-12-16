require("dotenv").config({ path: ".env.local" });
require("dotenv").config({ path: ".env", override: false });
const express = require("express");
const path = require("path");

const app = express();

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Adapts Netlify Function handler signature to Express
function netlifyAdapter(handler) {
  return async (req, res) => {
    const rawBody =
      req.body && typeof req.body === "object"
        ? JSON.stringify(req.body)
        : req.body || null;

    const event = {
      httpMethod: req.method,
      path: req.path,
      queryStringParameters: req.query || {},
      headers: req.headers || {},
      body: rawBody,
    };

    try {
      const result = await handler(event);
      if (result.headers) {
        Object.entries(result.headers).forEach(([k, v]) => res.setHeader(k, v));
      }
      res.status(result.statusCode).send(result.body);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
}

// API routes - BSPAY (Gateway Padrão Ativa)
const pixBspay = require("./functions/pix-bspay");
const checkPaymentBspay = require("./functions/check-payment-bspay");
const webhookBspay = require("./functions/webhook-bspay");
const testBspay = require("./functions/test-bspay-api");

// ElevaPay (Gateway Atual)
const pixElevapay = require("./functions/pix-elevapay");
const checkPaymentElevapay = require("./functions/check-payment-elevapay");
const webhookElevapay = require("./functions/webhook-elevapay");
const testElevapay = require("./functions/test-elevapay-api");

// PinkPay
const pixPinkpay = require("./functions/pix-pinkpay");
const checkPaymentPinkpay = require("./functions/check-payment-pinkpay");
const webhookPinkpay = require("./functions/webhook-pinkpay");
const testPinkpay = require("./functions/test-pinkpay-api");

// Legacy GorillaPay
const pixGorillapay = require("./functions/pix-gorillapay");
const checkPaymentGorillapay = require("./functions/check-payment-gorillapay");
const webhookGorillapay = require("./functions/webhook-gorillapay");
const testGorillapay = require("./functions/test-gorillapay-api");

// Legacy Blackcat
const pixBlackcat = require("./functions/pix-blackcat");
const checkPaymentBlackcat = require("./functions/check-payment-blackcat");
const webhookBlackcat = require("./functions/webhook-blackcat");
const testBlackcat = require("./functions/test-blackcat-api");

const notifyApproved = require("./functions/notify-approved");
const comprovanteUpload = require("./functions/comprovantes-upload");
const logAccess = require("./functions/log-access");
const consulta = require("./functions/consulta");
const debugRequest = require("./functions/debug-request");

// Debug route
app.all("/api/debug-request", netlifyAdapter(debugRequest.handler));

// Rotas padrão (apontando para ElevaPay - Gateway Atual)
app.all("/api/pix", netlifyAdapter(pixElevapay.handler));
app.all("/api/check-payment", netlifyAdapter(checkPaymentElevapay.handler));

// Rotas ElevaPay explícitas
app.all("/api/pix-elevapay", netlifyAdapter(pixElevapay.handler));
app.all("/api/check-payment-elevapay", netlifyAdapter(checkPaymentElevapay.handler));
app.all("/webhook/elevapay", netlifyAdapter(webhookElevapay.handler));
app.all("/api/test-elevapay", netlifyAdapter(testElevapay.handler));

// Rotas BSPAY (alternativa)
app.all("/api/pix-bspay", netlifyAdapter(pixBspay.handler));
app.all("/api/check-payment-bspay", netlifyAdapter(checkPaymentBspay.handler));
app.all("/webhook/bspay", netlifyAdapter(webhookBspay.handler));
app.all("/api/test-bspay", netlifyAdapter(testBspay.handler));

// Rotas PinkPay
app.all("/api/pix-pinkpay", netlifyAdapter(pixPinkpay.handler));
app.all("/api/check-payment-pinkpay", netlifyAdapter(checkPaymentPinkpay.handler));
app.all("/webhook/pinkpay", netlifyAdapter(webhookPinkpay.handler));
app.all("/api/test-pinkpay", netlifyAdapter(testPinkpay.handler));

// Rotas GorillaPay (compatibilidade)
app.all("/api/pix-gorillapay", netlifyAdapter(pixGorillapay.handler));
app.all("/api/check-payment-gorillapay", netlifyAdapter(checkPaymentGorillapay.handler));
app.all("/webhook/gorillapay", netlifyAdapter(webhookGorillapay.handler));
app.all("/api/test-gorillapay", netlifyAdapter(testGorillapay.handler));

// Rotas legadas Blackcat
app.all("/api/pix-blackcat", netlifyAdapter(pixBlackcat.handler));
app.all("/api/check-payment-blackcat", netlifyAdapter(checkPaymentBlackcat.handler));
app.all("/webhook/blackcat", netlifyAdapter(webhookBlackcat.handler));
app.all("/api/test-blackcat", netlifyAdapter(testBlackcat.handler));

app.all("/api/notify-approved", netlifyAdapter(notifyApproved.handler));
app.all("/api/comprovantes-upload", netlifyAdapter(comprovanteUpload.handler));
app.all("/api/comprovantes/upload.php", netlifyAdapter(comprovanteUpload.handler));
app.all("/api/log-access", netlifyAdapter(logAccess.handler));
app.all("/api/consulta.php", netlifyAdapter(consulta.handler));

// Serve static files (HTML, CSS, JS, fonts, img etc.)
app.use(express.static(path.join(__dirname), {
  setHeaders(res, filePath) {
    if (/\.(js|css|html)$/i.test(filePath)) {
      res.setHeader("Content-Type", `${getContentType(filePath)}; charset=utf-8`);
    }
  }
}));

function getContentType(filePath) {
  if (filePath.endsWith(".js")) return "application/javascript";
  if (filePath.endsWith(".css")) return "text/css";
  if (filePath.endsWith(".html")) return "text/html";
  return "application/octet-stream";
}

// SPA fallback — all unknown routes return index.html
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
