# ✅ CORREÇÃO ELEVAPAY - ERRO "CPF, nome e email são obrigatórios"

## 🔍 PROBLEMA IDENTIFICADO

O erro acontecia porque:

1. **Frontend enviava campos com prefixo `customer_`:**
   - `customer_name`
   - `customer_email`
   - `customer_cpf`
   - `customer_phone`

2. **API ElevaPay só aceitava sem prefixo:**
   - `name` ou `nome`
   - `email`
   - `cpf`
   - `phone` ou `telefone`

3. **Rota `/api/pix` apontava para BSPAY** ao invés de ElevaPay

## 🔧 CORREÇÕES APLICADAS

### 1. ✅ Atualizado `functions/pix-elevapay.js`
```javascript
// ANTES:
const cpf = body.cpf;
const name = body.name || body.nome;
const email = body.email;

// DEPOIS:
const cpf = body.cpf || body.customer_cpf || body.document;
const name = body.name || body.nome || body.customer_name;
const email = body.email || body.customer_email;
const phone = body.phone || body.telefone || body.customer_phone || body.celular;
```

### 2. ✅ Atualizado `api/pix.js`
```javascript
// ANTES: usava pix-bspay
const { handler } = require("../functions/pix-bspay");

// DEPOIS: usa pix-elevapay
const { handler } = require("../functions/pix-elevapay");
```

### 3. ✅ Criado `functions/pix.js`
Arquivo que o Netlify Functions usa para rotear `/api/pix` → ElevaPay

### 4. ✅ Corrigido variáveis de ambiente
Agora aceita tanto `ELEVAPAY_` quanto `ELEVA_` como prefixo:
- `ELEVA_CLIENT_ID` ou `ELEVAPAY_CLIENT_ID`
- `ELEVA_TOKEN` ou `ELEVAPAY_TOKEN`

## 🧪 COMO TESTAR

### Teste Local (opcional):
```bash
# 1. Inicie o servidor local
node local-server.js

# 2. Em outro terminal, rode o teste
node test-elevapay-agora.js
```

### Teste no Navegador:
1. Acesse sua aplicação
2. Preencha CPF, nome e email
3. Clique em gerar PIX
4. Agora deve funcionar sem erro!

## 📦 DEPLOY

Para aplicar as mudanças no Netlify:

```bash
git add .
git commit -m "fix: Corrigido integração ElevaPay - aceita customer_name/email/cpf"
git push
```

Ou faça deploy manual na interface do Netlify arrastando a pasta do projeto.

## ✨ RESULTADO

Agora o sistema:
- ✅ Aceita `customer_name` OU `name` OU `nome`
- ✅ Aceita `customer_email` OU `email`
- ✅ Aceita `customer_cpf` OU `cpf` OU `document`
- ✅ Aceita `customer_phone` OU `phone` OU `telefone` OU `celular`
- ✅ Rota `/api/pix` aponta para ElevaPay
- ✅ Funciona com as credenciais do `.env`

---

**Data da correção:** 15/12/2024
**Gateway:** ElevaPay (thiagopereiradeoliveira_17962707040001739)
