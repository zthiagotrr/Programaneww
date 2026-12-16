# 🚀 Guia Completo de Deploy

Este guia mostra como fazer o deploy do sistema CNH em diferentes plataformas.

## ✅ Status Atual

- ✅ Código enviado para o GitHub
- ✅ Repositório: https://github.com/guiempresa23-jpg/telathnovo1
- ✅ Arquivos de configuração criados (netlify.toml, vercel.json)
- ✅ Pronto para deploy em produção

## 🌐 Opções de Deploy

### 1️⃣ Netlify (RECOMENDADO - Mais fácil)

**Por que Netlify?**
- ✅ Deploy automático do GitHub
- ✅ HTTPS grátis
- ✅ Suporte nativo para Netlify Functions
- ✅ 100GB de largura de banda grátis/mês
- ✅ Deploy contínuo (CI/CD)

**Passo a Passo:**

1. **Acesse o Netlify**
   ```
   https://app.netlify.com/signup
   ```
   - Faça login com sua conta GitHub

2. **Importar Projeto**
   - Clique em "Add new site" → "Import an existing project"
   - Clique em "Deploy with GitHub"
   - Autorize o Netlify a acessar seus repositórios
   - Selecione `guiempresa23-jpg/telathnovo1`

3. **Configurar Build**
   ```
   Build command: npm run build
   Publish directory: dist
   Functions directory: functions
   ```
   
   O arquivo `netlify.toml` já está configurado, então pode deixar em branco!

4. **Adicionar Variáveis de Ambiente**
   - Vá em "Site settings" → "Environment variables"
   - Clique em "Add a variable"
   - Adicione cada variável:

   ```env
   SUPABASE_URL=sua_url_supabase
   SUPABASE_KEY=sua_chave_supabase
   BSPAY_API_KEY=sua_chave_bspay
   BSPAY_SECRET=seu_secret_bspay
   PINKPAY_API_KEY=sua_chave_pinkpay
   PINKPAY_SECRET=seu_secret_pinkpay
   ```

5. **Deploy!**
   - Clique em "Deploy site"
   - Aguarde 2-3 minutos
   - Seu site estará no ar em: `https://seu-site.netlify.app`

6. **Configurar Domínio Customizado (Opcional)**
   - Vá em "Domain settings"
   - Clique em "Add custom domain"
   - Siga as instruções para configurar seu domínio

**URLs após deploy:**
```
Site principal: https://seu-site.netlify.app
Interface teste: https://seu-site.netlify.app/test-interface.html
Diagnóstico: https://seu-site.netlify.app/diagnose.html
API PIX: https://seu-site.netlify.app/api/pix
```

---

### 2️⃣ Vercel (Alternativa excelente)

**Por que Vercel?**
- ✅ Muito rápido (Edge Network global)
- ✅ Integração perfeita com GitHub
- ✅ 100GB de largura de banda grátis
- ✅ Serverless Functions incluídas

**Passo a Passo:**

1. **Acesse o Vercel**
   ```
   https://vercel.com/signup
   ```
   - Faça login com GitHub

2. **Importar Projeto**
   - Clique em "Add New" → "Project"
   - Encontre `telathnovo1` na lista
   - Clique em "Import"

3. **Configurar**
   - Framework Preset: **Other**
   - Build Command: `npm run build` (ou deixe em branco)
   - Output Directory: `dist`
   - Install Command: `npm install`

4. **Adicionar Variáveis de Ambiente**
   - Expanda "Environment Variables"
   - Adicione todas as variáveis (mesmas do Netlify)

5. **Deploy!**
   - Clique em "Deploy"
   - Aguarde 2-3 minutos
   - Seu site estará em: `https://seu-projeto.vercel.app`

---

### 3️⃣ Railway (Para aplicações Node.js completas)

**Por que Railway?**
- ✅ Suporta aplicações Node.js tradicionais
- ✅ Banco de dados integrado se necessário
- ✅ $5 de crédito grátis/mês

**Passo a Passo:**

1. **Acesse o Railway**
   ```
   https://railway.app/login
   ```

2. **Novo Projeto**
   - Clique em "New Project"
   - Selecione "Deploy from GitHub repo"
   - Escolha `telathnovo1`

3. **Configurar**
   - Railway detectará automaticamente que é Node.js
   - Adicione as variáveis de ambiente na aba "Variables"

4. **Deploy Automático**
   - Railway fará o deploy automaticamente
   - URL: `https://seu-app.up.railway.app`

---

### 4️⃣ Render (Plano gratuito generoso)

**Por que Render?**
- ✅ 750 horas grátis/mês
- ✅ Muito simples de usar
- ✅ HTTPS automático

**Passo a Passo:**

1. **Acesse o Render**
   ```
   https://render.com/register
   ```

2. **Novo Web Service**
   - Clique em "New" → "Web Service"
   - Conecte com GitHub
   - Selecione `telathnovo1`

3. **Configurar**
   ```
   Name: cnh-sistema
   Environment: Node
   Build Command: npm install
   Start Command: npm start
   ```

4. **Adicionar Variáveis de Ambiente**
   - Vá na seção "Environment"
   - Adicione todas as variáveis

5. **Deploy**
   - Clique em "Create Web Service"
   - URL: `https://cnh-sistema.onrender.com`

---

## 🔑 Variáveis de Ambiente

Independente da plataforma escolhida, você precisará configurar estas variáveis:

### Obrigatórias:

```env
# Supabase (Banco de Dados)
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# BSPAY (Gateway Principal)
BSPAY_API_KEY=sua_chave_aqui
BSPAY_SECRET=seu_secret_aqui
```

### Opcionais (outros gateways):

```env
# PinkPay
PINKPAY_API_KEY=sua_chave
PINKPAY_SECRET=seu_secret

# GorillaPay
GORILLAPAY_API_KEY=sua_chave
GORILLAPAY_SECRET=seu_secret

# WinnerPay
WINNER_API_KEY=sua_chave
WINNER_SECRET=seu_secret
```

### Como obter as credenciais:

1. **Supabase:**
   - Acesse https://supabase.com
   - Crie um projeto
   - Vá em Settings → API
   - Copie a URL e a API Key

2. **BSPAY:**
   - Acesse https://bspay.co
   - Faça cadastro/login
   - Vá em API Keys
   - Gere suas credenciais

3. **PinkPay:**
   - Acesse https://pinkpay.me
   - Entre em contato com suporte para API
   - Solicite suas credenciais

---

## 🧪 Testar Após Deploy

Depois que o deploy estiver completo:

1. **Teste a Interface Principal**
   ```
   https://seu-site.com
   ```

2. **Teste a Interface Alternativa** (se a principal não funcionar)
   ```
   https://seu-site.com/test-interface.html
   ```

3. **Execute Diagnóstico**
   ```
   https://seu-site.com/diagnose.html
   ```

4. **Teste a API**
   ```bash
   curl https://seu-site.com/api/test-bspay
   ```

---

## 🔄 Deploy Automático (CI/CD)

Todas as plataformas acima oferecem deploy automático:

**Como funciona:**
1. Você faz commit no GitHub
2. Push para a branch `main`
3. A plataforma detecta a mudança
4. Faz build e deploy automaticamente
5. Seu site é atualizado em 2-3 minutos

**Exemplo:**
```bash
git add .
git commit -m "feat: adicionar nova funcionalidade"
git push origin main
# Deploy automático será iniciado!
```

---

## 🌍 Domínio Personalizado

### Netlify:
1. Vá em "Domain settings"
2. Clique em "Add custom domain"
3. Digite seu domínio (ex: cnhtaxa.com.br)
4. Configure DNS conforme instruções

### Vercel:
1. Vá em "Settings" → "Domains"
2. Adicione seu domínio
3. Configure registros DNS

### Railway/Render:
1. Vá em configurações do projeto
2. Adicione domínio customizado
3. Configure CNAME para o domínio fornecido

---

## 🐛 Problemas Comuns

### Build falha no deploy

**Solução:**
```bash
# Teste localmente primeiro
npm run build

# Se funcionar local, verifique:
# - Node version (use 18.x)
# - Variáveis de ambiente estão corretas
```

### APIs não funcionam

**Solução:**
- Verifique se as variáveis de ambiente estão configuradas
- Teste com `/api/test-bspay`
- Veja os logs da plataforma

### Interface não carrega

**Solução:**
- Use a interface alternativa: `/test-interface.html`
- Execute diagnóstico: `/diagnose.html`
- Limpe cache do navegador

---

## 📊 Monitoramento

Após deploy, monitore:

### Netlify:
- Analytics na dashboard
- Logs em "Functions"
- Erros em tempo real

### Vercel:
- Analytics integrado
- Logs serverless
- Performance insights

### Railway/Render:
- Logs em tempo real
- Métricas de uso
- Status de saúde

---

## 🎯 Checklist Final

Antes de considerar o deploy completo:

- [ ] Site principal está acessível
- [ ] Interface de teste funciona
- [ ] API responde corretamente
- [ ] Variáveis de ambiente configuradas
- [ ] HTTPS ativo
- [ ] Logs não mostram erros críticos
- [ ] Teste completo do fluxo de pagamento
- [ ] Webhooks configurados (se necessário)
- [ ] Domínio customizado configurado (opcional)

---

## 📞 Suporte

Se tiver problemas:

1. Verifique os logs da plataforma
2. Use `/diagnose.html` para diagnóstico
3. Consulte `SOLUCAO-INTERFACE.md`
4. Abra issue no GitHub

---

## 🎉 Parabéns!

Seu sistema está no ar! 🚀

**Próximos passos:**
- Configure domínio personalizado
- Configure monitoring/alertas
- Implemente backups regulares
- Configure analytics mais detalhados

---

**Última atualização:** ${new Date().toLocaleDateString('pt-BR')}
**Status:** ✅ Pronto para deploy em produção
