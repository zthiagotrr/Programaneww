# 🔗 Integração BSPAY PIX - Guia Rápido

> **STATUS**: ✅ **INTEGRAÇÃO COMPLETA E FUNCIONAL**

## 📝 Resumo Executivo

A integração com BSPAY para geração de QR codes PIX está **totalmente implementada** no projeto. O sistema é capaz de:

- Gerar QR codes PIX em tempo real
- Registrar transações em Supabase
- Receber notificações de pagamento via webhook
- Rastrear conversões com UTMify
- Validar e processar dados de pagadores

## 🎯 Endpoints Disponíveis

### Gerar QR Code PIX
```
POST /api/pix
Content-Type: application/json

{
  "amount": 127.30,
  "nome": "João Silva",
  "email": "joao@email.com",
  "cpf": "12345678901",
  "phone": "11999999999",
  "utm_source": "google",
  "utm_campaign": "campaign1"
}
```

**Resposta (200 OK)**:
```json
{
  "success": true,
  "pixCode": "00020101021226640014br.gov.bcb.pix...",
  "amount": 127.30,
  "transaction_id": "03553b00d4b3e0f32fd398e558a2c99c",
  "status": "pending"
}
```

### Webhook (Callback de Pagamento)
```
POST /api/webhook/bspay
```

Eventos suportados:
- `cashin.confirmed` → Transição para `paid`
- `cashin.refunded` → Transição para `refunded`
- `chargeback.opened` → Transição para `chargeback`

## 🔧 Configuração Requerida

### Variáveis de Ambiente (`.env`)

```env
# ⚠️ OBRIGATÓRIO
BSPAY_CLIENT_ID=zthiagootr_1a07acf1ccc01ebb
BSPAY_CLIENT_SECRET=746135c11418912711f596b37122ddfbc3ab98c02b3b19b4c43ee9afbab7a6e3
BSPAY_API_BASE=https://api.bspay.co

# ✅ RECOMENDADO
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-secreta
UTMIFY_TOKEN=seu-token-utmify
URL=https://seu-site.com
```

## 📁 Arquivos Principais

| Arquivo | Função |
|---------|--------|
| `functions/lib/bspay.js` | Cliente HTTP para API BSPAY |
| `functions/pix-bspay.js` | Handler de geração de PIX |
| `functions/webhook-bspay.js` | Handler de webhooks |
| `api/pix.js` | Rota da API |
| `api/webhook-bspay.js` | Rota do webhook |

## 🚀 Como Usar no Frontend

### JavaScript/Fetch
```javascript
const response = await fetch('/api/pix', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    amount: 127.30,
    nome: 'João',
    email: 'joao@email.com',
    cpf: '12345678901',
    phone: '11999999999'
  })
});

const data = await response.json();
if (data.success) {
  console.log('QR Code:', data.pixCode);
}
```

### React Hook
```jsx
const [qrCode, setQrCode] = useState(null);

const gerarPix = async (dadosFormulario) => {
  const res = await fetch('/api/pix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dadosFormulario)
  });
  const data = await res.json();
  setQrCode(data.pixCode);
};
```

## ✅ Testes

### Testar Integração
```bash
node functions/test-integration-bspay.js
```

### Testar Geração de PIX
```bash
curl -X POST http://localhost:3000/api/pix \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 10.00,
    "nome": "Teste",
    "email": "teste@email.com",
    "cpf": "12345678901",
    "phone": "11999999999"
  }'
```

## 📊 Fluxo de Dados

```
Frontend Form
    ↓
POST /api/pix
    ↓
pix-bspay.js (validação)
    ↓
bspay.js (chamada API)
    ↓
BSPAY API (geração do QR)
    ↓
Resposta com código PIX
    ↓
Supabase Insert (transação)
    ↓
Frontend (exibe QR code)
    ↓
[Usuário escaneia e paga]
    ↓
BSPAY webhook
    ↓
webhook-bspay.js
    ↓
Supabase Update (status: paid)
    ↓
UTMify (tracking)
```

## 🔒 Segurança

- ✅ Autenticação OAuth2 com cache
- ✅ Validação de CPF
- ✅ Whitelist de IP (BSPAY)
- ✅ Timeouts em requisições
- ✅ Tratamento de erros

## 🆘 Solução de Problemas

### "BSPAY_CLIENT_ID não configurado"
**Solução**: Adicione as credenciais ao `.env` ou `credentials.js`

### "Falha ao conectar com BSPAY"
**Solução**: 
- Verifique conexão com internet
- Valide credenciais
- Aumente timeout se necessário

### "Webhook não funciona"
**Solução**:
- Confirme IP BSPAY na whitelist
- Teste com `BSPAY_BYPASS_IP_CHECK=true` em desenvolvimento
- Valide URL pública em `.env` (URL=https://seu-site.com)

### "CPF inválido"
**Solução**: Sistema gera CPF válido automaticamente se o informado for inválido

## 📚 Documentação Completa

- Ver: `Integração BSPAY PIX - Resumo Técnico` (PDF)
- Ver: `Guia de Uso - Integração BSPAY PIX` (exemplos de código)

## 🎓 Próximas Melhorias (Opcional)

- [ ] Dashboard de transações
- [ ] Relatório de reconciliação
- [ ] Integração com SMS/Email
- [ ] Rate limiting
- [ ] Retry automático
- [ ] Split de pagamento

## 📞 Suporte Técnico

Para problemas, verificar em ordem:
1. Credenciais em `.env`
2. Logs do servidor (console)
3. Status em Supabase
4. IP whitelist em BSPAY
5. Webhook delivery em painel BSPAY

---

**Última atualização**: Novembro 2026  
**Versão**: 1.0 (Estável)  
**Mantido por**: Sistema de Integração
