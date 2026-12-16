# 🚀 DEPLOY FINAL - Sistema CNH PIX

## ✅ Status Pré-Deploy

- [x] Código completo no GitHub
- [x] Gateway ElevaPay integrada e testada
- [x] PIX gerando com sucesso (ID: 82d390f5-5366-4245-a7ad-d2b55d3fc940)
- [x] Validação de CPF implementada
- [x] Interface funcional (principal + fallback)
- [x] Documentação completa
- [x] Configuração Netlify pronta

**Repositório:** https://github.com/guiempresa23-jpg/telathnovo1

---

## 🎯 PASSO A PASSO - DEPLOY NO NETLIFY

### 1️⃣ Acesse o Netlify

1. Vá para: https://app.netlify.com
2. Faça login com sua conta GitHub
3. Clique em **"Add new site"** → **"Import an existing project"**

### 2️⃣ Conecte o Repositório

1. Escolha **"Deploy with GitHub"**
2. Autorize o Netlify a acessar seu GitHub (se necessário)
3. Busque e selecione: **guiempresa23-jpg/telathnovo1**
4. Clique em **"Deploy"**

### 3️⃣ Configure o Build

Netlify deve detectar automaticamente as configurações do `netlify.toml`:

```
Build command: npm run build
Publish directory: dist
Functions directory: functions
```

Se não detectar, configure manualmente:
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Functions directory:** `functions`

### 4️⃣ Configure as Variáveis de Ambiente

**IMPORTANTE:** Antes de fazer o deploy, adicione as variáveis de ambiente:

1. No painel do Netlify, vá em **"Site settings"** → **"Environment variables"**
2. Clique em **"Add a variable"** e adicione cada uma:

```env
ELEVAPAY_CLIENT_ID
thiagopereiradeoliveira_17962707040001739

ELEVAPAY_TOKEN
ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp

NODE_ENV
production
```

**Opcional (para Supabase):**
```env
SUPABASE_URL
sua_url_supabase

SUPABASE_KEY
sua_chave_supabase
```

### 5️⃣ Configure o Webhook (Depois do Deploy)

Após o primeiro deploy, você receberá uma URL como:
```
https://seu-site-123abc.netlify.app
```

Adicione mais uma variável de ambiente:
```env
ELEVAPAY_WEBHOOK_URL
https://seu-site-123abc.netlify.app/.netlify/functions/webhook-elevapay
```

Depois, vá em **"Deploys"** → **"Trigger deploy"** → **"Clear cache and deploy site"**

### 6️⃣ Faça o Deploy

1. Clique em **"Deploy site"**
2. Aguarde o build (1-3 minutos)
3. Quando aparecer **"Published"**, seu site está no ar! 🎉

---

## 🧪 TESTE PÓS-DEPLOY

### Teste 1: Conexão com API
Acesse:
```
https://seu-site.netlify.app/.netlify/functions/test-elevapay-api
```

Esperado:
```json
{
  "success": true,
  "message": "Conexão com ElevaPay OK"
}
```

### Teste 2: Interface Principal
Acesse:
```
https://seu-site.netlify.app
```

Deve carregar a interface de pagamento CNH

### Teste 3: Interface Alternativa
Acesse:
```
https://seu-site.netlify.app/test-interface.html
```

Deve mostrar a interface de teste com todos os campos

### Teste 4: Gerar PIX Real

1. Acesse a interface principal
2. Preencha com CPF válido: **12345678909**
3. Complete os outros campos
4. Clique em "Gerar PIX"
5. Deve retornar:
   - QR Code
   - Código PIX (copia e cola)
   - ID da transação
   - Valor R$ 127,30

---

## 🔧 CONFIGURAÇÕES OPCIONAIS

### Custom Domain (Domínio Personalizado)

1. No Netlify, vá em **"Domain settings"**
2. Clique em **"Add custom domain"**
3. Digite seu domínio (ex: `cnhth.com`)
4. Siga as instruções para configurar DNS
5. Netlify fornece SSL grátis automaticamente

### Supabase (Histórico de Transações)

1. Crie conta em: https://supabase.com
2. Crie um novo projeto
3. Copie a URL e a chave API
4. Adicione nas variáveis de ambiente do Netlify:
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
5. Crie a tabela no SQL Editor:

```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id TEXT UNIQUE NOT NULL,
  cpf TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL,
  pix_code TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_transaction_id ON transactions(transaction_id);
CREATE INDEX idx_cpf ON transactions(cpf);
CREATE INDEX idx_status ON transactions(status);
```

---

## 📊 MONITORAMENTO

### Logs de Deploy
- Vá em **"Deploys"** → clique no último deploy → **"Deploy log"**

### Logs de Função
- Vá em **"Functions"** → clique na função → **"Function log"**

### Analytics
- Vá em **"Analytics"** para ver acessos e performance

---

## 🐛 SOLUÇÃO DE PROBLEMAS

### Build Falhou
1. Verifique se `package.json` tem todos os scripts:
   ```json
   "scripts": {
     "build": "echo 'Build completed'",
     "start": "node local-server.js"
   }
   ```
2. Verifique os logs de build para erros específicos

### Função não responde (502/404)
1. Verifique se as variáveis de ambiente estão configuradas
2. Teste localmente: `netlify dev`
3. Verifique os logs da função

### PIX não gera
1. Verifique variáveis `ELEVAPAY_CLIENT_ID` e `ELEVAPAY_TOKEN`
2. Use CPF válido (12345678909)
3. Verifique logs da função `pix-elevapay`

### Interface não carrega
1. Teste a interface alternativa: `/test-interface.html`
2. Limpe cache do Netlify: **"Trigger deploy"** → **"Clear cache and deploy"**
3. Verifique console do navegador (F12)

---

## 🎉 CHECKLIST FINAL

Após o deploy, verifique:

- [ ] Site acessível na URL do Netlify
- [ ] API de teste responde (`/api/test-elevapay`)
- [ ] Interface principal carrega
- [ ] Interface alternativa funciona
- [ ] Consegue gerar PIX com CPF válido
- [ ] QR Code é exibido
- [ ] Código PIX pode ser copiado
- [ ] Webhook configurado (se aplicável)
- [ ] Variáveis de ambiente corretas
- [ ] SSL ativo (HTTPS)

---

## 📞 SUPORTE

**Repositório:** https://github.com/guiempresa23-jpg/telathnovo1

**Documentação:**
- `ELEVAPAY-INTEGRATION.md` - Integração ElevaPay
- `DEPLOY-NETLIFY-PASSO-A-PASSO.md` - Deploy detalhado
- `TESTE-FINAL-APROVADO.txt` - Resultados dos testes
- `RESUMO-EXECUTIVO.md` - Visão geral do projeto

**APIs de Teste Locais:**
```bash
npm start
# Teste: http://localhost:3000/api/test-elevapay-api
```

---

**🚀 Próximo passo:** Acesse https://app.netlify.com e siga o Passo 1

**Tempo estimado:** 10-15 minutos

**✅ Sistema 100% pronto para produção!**
