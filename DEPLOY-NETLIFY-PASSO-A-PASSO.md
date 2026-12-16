# 🚀 Deploy no Netlify - Passo a Passo

## ✅ Status Atual

- ✅ Código no GitHub: https://github.com/guiempresa23-jpg/telathnovo1
- ✅ Tudo testado e funcionando localmente
- ✅ Gateway ElevaPay integrada
- ✅ PIX gerando com sucesso
- ✅ Pronto para produção!

---

## 📋 Pré-requisitos

- [x] Código no GitHub (já feito!)
- [ ] Conta no Netlify (gratuita)
- [ ] Variáveis de ambiente preparadas

---

## 🎯 PASSO 1: Criar Conta no Netlify

1. Acesse: **https://app.netlify.com/signup**

2. Clique em **"Sign up with GitHub"**

3. Autorize o Netlify a acessar seus repositórios

4. ✅ Pronto! Conta criada

---

## 🎯 PASSO 2: Importar Projeto do GitHub

1. No dashboard do Netlify, clique em **"Add new site"**

2. Selecione **"Import an existing project"**

3. Clique em **"Deploy with GitHub"**

4. Autorize o acesso (se necessário)

5. Procure e selecione: **`guiempresa23-jpg/telathnovo1`**

6. Configure as opções de build:

   ```
   Branch to deploy: main
   
   Build command: npm run build
   
   Publish directory: dist
   
   Functions directory: functions
   ```

   **IMPORTANTE:** O arquivo `netlify.toml` já está configurado, então pode deixar em branco!

7. Clique em **"Deploy site"**

8. ⏳ Aguarde 2-3 minutos enquanto faz o build

---

## 🎯 PASSO 3: Configurar Variáveis de Ambiente

**IMPORTANTE:** O site não funcionará até configurar as variáveis!

1. Vá em **"Site settings"** (no menu lateral)

2. Clique em **"Environment variables"** (ou "Build & deploy" → "Environment")

3. Clique em **"Add a variable"**

4. Adicione CADA variável abaixo:

### Variáveis Obrigatórias:

```env
Nome: ELEVAPAY_CLIENT_ID
Valor: thiagopereiradeoliveira_17962707040001739
```

```env
Nome: ELEVAPAY_TOKEN
Valor: ev_0aG1SyaW2iGzlnTlm4ppwqo3EbFosUyOp3wW4KfuY3PaXGF4Qmu5AXXS5gp5Aafp
```

```env
Nome: ELEVAPAY_WEBHOOK_URL
Valor: https://SEU-SITE.netlify.app/webhook/elevapay
```
⚠️ **Substitua `SEU-SITE` pelo nome real do seu site Netlify!**

### Variáveis Opcionais (recomendadas):

```env
Nome: SUPABASE_URL
Valor: (sua URL do Supabase, se tiver)
```

```env
Nome: SUPABASE_KEY
Valor: (sua chave do Supabase, se tiver)
```

5. Clique em **"Save"** para cada variável

---

## 🎯 PASSO 4: Redeploy com Variáveis

1. Vá em **"Deploys"** (menu superior)

2. Clique em **"Trigger deploy"** → **"Clear cache and deploy site"**

3. ⏳ Aguarde o novo deploy (2-3 minutos)

4. ✅ Quando ficar verde, está pronto!

---

## 🎯 PASSO 5: Testar Site em Produção

1. **Encontre sua URL:**
   - Aparece no topo: `https://seu-site-xxxxx.netlify.app`

2. **Acesse o site:**
   ```
   https://seu-site-xxxxx.netlify.app
   ```

3. **Teste a interface de teste:**
   ```
   https://seu-site-xxxxx.netlify.app/test-interface.html
   ```

4. **Teste a API ElevaPay:**
   ```
   https://seu-site-xxxxx.netlify.app/api/test-elevapay
   ```

5. **Crie um PIX de teste:**
   - Use CPF válido: `12345678909`
   - Preencha nome e email
   - Clique em "Gerar PIX"
   - ✅ Deve funcionar!

---

## 🎯 PASSO 6: Configurar Domínio Personalizado (Opcional)

Se você tem um domínio próprio:

1. Vá em **"Domain settings"**

2. Clique em **"Add custom domain"**

3. Digite seu domínio (ex: `cnhtaxa.com.br`)

4. Siga as instruções para configurar DNS:
   - Adicione registro CNAME ou A no seu registrador de domínio
   - Aponte para o endereço fornecido pelo Netlify

5. Aguarde propagação DNS (pode levar até 48h)

6. ✅ HTTPS automático será configurado

7. **IMPORTANTE:** Atualize a variável `ELEVAPAY_WEBHOOK_URL`:
   ```
   https://seu-dominio.com.br/webhook/elevapay
   ```

---

## ✅ Checklist de Verificação

Após o deploy, verifique:

- [ ] Site está acessível
- [ ] Interface principal carrega
- [ ] Interface de teste funciona
- [ ] `/api/test-elevapay` retorna sucesso
- [ ] Consegue criar PIX de teste
- [ ] QR Code é gerado
- [ ] Transaction ID aparece
- [ ] Webhook URL está correta

---

## 🔧 Troubleshooting

### Problema: "Site not found" ou erro 404

**Solução:**
- Verifique se o deploy terminou (ícone verde)
- Aguarde 1-2 minutos após deploy
- Limpe cache do navegador (Ctrl + F5)

### Problema: "Function not found" ou erros de API

**Solução:**
- Verifique se as variáveis de ambiente estão configuradas
- Faça um novo deploy: "Clear cache and deploy site"
- Veja os logs de função no Netlify

### Problema: Erro ao gerar PIX

**Solução:**
1. Teste o endpoint de teste:
   ```
   https://seu-site.netlify.app/api/test-elevapay
   ```

2. Verifique se retorna:
   ```json
   {
     "success": true,
     "message": "✅ Conexão com ElevaPay estabelecida..."
   }
   ```

3. Se der erro, verifique as variáveis de ambiente

4. Use CPF válido: `12345678909`

### Problema: Webhook não funciona

**Solução:**
1. Certifique-se que a URL do webhook está correta
2. Use HTTPS (obrigatório)
3. Formato correto: `https://seu-site.netlify.app/webhook/elevapay`
4. Teste manualmente:
   ```bash
   curl -X POST https://seu-site.netlify.app/webhook/elevapay \
     -H "Content-Type: application/json" \
     -d '{"id":"test","status":"paid"}'
   ```

---

## 📊 Monitoramento

### Ver Logs das Funções:

1. Vá em **"Functions"** no menu lateral
2. Clique na função (ex: `pix-elevapay`)
3. Veja logs em tempo real
4. Útil para debugar problemas

### Ver Logs de Deploy:

1. Vá em **"Deploys"**
2. Clique no deploy específico
3. Veja o log completo do build
4. Procure por erros em vermelho

### Analytics:

1. Vá em **"Analytics"**
2. Veja visitantes, requests, etc.
3. Gratuito até 1 milhão de requests/mês

---

## 🚀 Deploy Automático (CI/CD)

O Netlify já está configurado para deploy automático!

**Como funciona:**
1. Você faz alterações no código
2. Faz commit: `git commit -m "minhas mudanças"`
3. Faz push: `git push origin main`
4. Netlify detecta automaticamente
5. Faz build e deploy em 2-3 minutos
6. ✅ Site atualizado!

**Ver status:**
- Badge no README (opcional)
- Notificações por email
- Dashboard do Netlify

---

## 💡 Dicas Importantes

### Performance:

- ✅ Netlify usa CDN global (rápido!)
- ✅ Cache automático de assets
- ✅ Compression automática (gzip/brotli)

### Segurança:

- ✅ HTTPS automático (Let's Encrypt)
- ✅ Headers de segurança já configurados
- ✅ Variáveis de ambiente protegidas

### Limites do Plano Grátis:

- ✅ 100GB largura de banda/mês
- ✅ 125k requests de função/mês
- ✅ 300 minutos de build/mês
- ✅ Ilimitado sites

**É mais que suficiente para começar!**

---

## 🎯 Próximos Passos Após Deploy

1. **Configurar Supabase (opcional mas recomendado):**
   - Histórico de transações
   - Logs persistentes
   - Dashboard de admin

2. **Configurar Monitoring:**
   - Sentry para erros
   - Google Analytics
   - LogRocket para sessões

3. **Testar Pagamento Real:**
   - Criar PIX real
   - Pagar com banco
   - Verificar webhook

4. **Otimizações:**
   - Adicionar cache de API
   - Otimizar imagens
   - Configurar rate limiting

---

## 📞 Precisa de Ajuda?

### Documentação Oficial:
- Netlify: https://docs.netlify.com
- Netlify Functions: https://docs.netlify.com/functions/overview

### Suporte:
- Community: https://answers.netlify.com
- Twitter: @Netlify

### Nossos Docs:
- `README.md` - Visão geral
- `DEPLOY-GUIDE.md` - Guia completo
- `ELEVAPAY-INTEGRATION.md` - Integração API

---

## ✅ Deploy Completo!

Parabéns! 🎉 Seu site está no ar!

**URLs Importantes:**

- Site: `https://seu-site.netlify.app`
- Interface Teste: `https://seu-site.netlify.app/test-interface.html`
- API Teste: `https://seu-site.netlify.app/api/test-elevapay`
- Webhook: `https://seu-site.netlify.app/webhook/elevapay`

**Repositório:** https://github.com/guiempresa23-jpg/telathnovo1

---

**Criado em:** ${new Date().toLocaleDateString('pt-BR')}

**Status:** ✅ Pronto para deploy em produção!
