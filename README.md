# 🏛️ Sistema CNH - Taxa TH

[![Deploy Status](https://img.shields.io/badge/deploy-ready-brightgreen)](https://github.com/guiempresa23-jpg/telathnovo1)
[![Gateway](https://img.shields.io/badge/gateway-ElevaPay-purple)](https://elevapayments.live)
[![License](https://img.shields.io/badge/license-private-red)](LICENSE)

Sistema completo para processamento de pagamentos de taxa CNH via PIX com múltiplos gateways de pagamento.

## 🚀 Status do Projeto

✅ **Código:** Versionado no GitHub
✅ **Gateway:** ElevaPay integrada e testada
✅ **PIX:** Gerando com sucesso (100% funcional)
✅ **Testes:** Aprovados
✅ **Deploy:** Pronto para produção

📦 **Repositório:** [guiempresa23-jpg/telathnovo1](https://github.com/guiempresa23-jpg/telathnovo1)

## ⚡ Deploy Rápido

**Deploy com 1 clique no Netlify:**

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/guiempresa23-jpg/telathnovo1)

Ou siga o [Guia de Deploy Passo a Passo](DEPLOY-NETLIFY-PASSO-A-PASSO.md)

## 🌟 Funcionalidades

- ✅ Geração de PIX via múltiplos gateways (BSPAY, PinkPay, GorillaPay, etc)
- ✅ Verificação automática de pagamentos
- ✅ Interface de usuário moderna com React
- ✅ Interface alternativa para fallback
- ✅ Sistema de diagnóstico integrado
- ✅ Tracking de conversão (Meta Pixel, UTMify)
- ✅ Consulta de CPF
- ✅ Upload de comprovantes
- ✅ Webhooks para notificações

## 🛠️ Tecnologias

- **Frontend:** React (build minificado)
- **Backend:** Node.js + Express
- **Banco de Dados:** Supabase
- **Gateways de Pagamento:** BSPAY (padrão), PinkPay, GorillaPay, Blackcat
- **Analytics:** Meta Pixel, UTMify

## 📦 Instalação Local

```bash
# Clonar o repositório
git clone https://github.com/guiempresa23-jpg/telathnovo1.git
cd telathnovo1

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com suas credenciais

# Iniciar servidor local
npm start
```

O servidor estará disponível em `http://localhost:3000`

## 🌐 Deploy em Produção

### Opção 1: Netlify (Recomendado)

1. Faça login no [Netlify](https://netlify.com)
2. Clique em "Add new site" → "Import an existing project"
3. Conecte com o GitHub e selecione o repositório `telathnovo1`
4. Configure:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
5. Adicione as variáveis de ambiente na seção "Environment variables"
6. Clique em "Deploy site"

### Opção 2: Vercel

1. Faça login no [Vercel](https://vercel.com)
2. Clique em "Add New" → "Project"
3. Importe o repositório do GitHub
4. Configure as variáveis de ambiente
5. Clique em "Deploy"

### Opção 3: Railway

1. Faça login no [Railway](https://railway.app)
2. Clique em "New Project" → "Deploy from GitHub repo"
3. Selecione o repositório
4. Adicione as variáveis de ambiente
5. Railway fará o deploy automático

### Opção 4: Render

1. Faça login no [Render](https://render.com)
2. Clique em "New" → "Web Service"
3. Conecte com o GitHub
4. Configure:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Adicione as variáveis de ambiente
6. Clique em "Create Web Service"

## 🔧 Configuração

### Variáveis de Ambiente Necessárias

```env
# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# BSPAY (Gateway Padrão)
BSPAY_API_KEY=your_bspay_key
BSPAY_SECRET=your_bspay_secret

# PinkPay
PINKPAY_API_KEY=your_pinkpay_key
PINKPAY_SECRET=your_pinkpay_secret

# Outros (opcional)
PORT=3000
NODE_ENV=production
```

## 📋 Comandos

```bash
# Desenvolvimento
npm start              # Inicia servidor local

# Build
npm run build         # Gera arquivos de produção

# Teste de APIs
curl http://localhost:3000/api/test-bspay
```

## 🔍 Páginas Especiais

### Interface de Teste
`/test-interface.html` - Interface alternativa funcional mesmo se o React falhar

### Diagnóstico
`/diagnose.html` - Sistema completo de diagnóstico e testes

### Interface Principal
`/` - Interface principal com React

## 🐛 Solução de Problemas

### Interface não carrega / Comandos não aparecem

1. Acesse `/test-interface.html` para usar a interface alternativa
2. Execute `/diagnose.html` para diagnosticar o problema
3. Limpe o cache do navegador (Ctrl + Shift + Delete)
4. Verifique o console do navegador (F12) para erros

### Problemas com API

1. Verifique se as variáveis de ambiente estão configuradas
2. Teste o endpoint: `GET /api/test-bspay`
3. Verifique os logs do servidor

### Mais informações

Consulte os arquivos:
- `SOLUCAO-INTERFACE.md` - Documentação completa de solução de problemas
- `INICIO-RAPIDO.txt` - Guia rápido de início

## 📊 Endpoints da API

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/pix` | POST | Gerar PIX (gateway padrão) |
| `/api/check-payment` | GET | Verificar status do pagamento |
| `/api/pix-bspay` | POST | Gerar PIX via BSPAY |
| `/api/pix-pinkpay` | POST | Gerar PIX via PinkPay |
| `/api/consulta.php` | POST | Consultar dados por CPF |
| `/api/test-bspay` | GET | Testar conexão com BSPAY |
| `/webhook/bspay` | POST | Webhook BSPAY |
| `/webhook/pinkpay` | POST | Webhook PinkPay |

## 📄 Estrutura do Projeto

```
├── assets/                 # JavaScript e CSS minificados
├── functions/             # Netlify Functions (APIs)
├── public/                # Arquivos estáticos
├── fonts/                 # Fontes customizadas
├── img/                   # Imagens
├── index.html            # Página principal
├── test-interface.html   # Interface de teste
├── diagnose.html         # Página de diagnóstico
├── fix-interface.js      # Script de correção automática
├── local-server.js       # Servidor de desenvolvimento
├── CONFIG.js             # Configurações centralizadas
└── package.json          # Dependências
```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto é privado e proprietário.

## 📞 Suporte

Para problemas ou dúvidas:
1. Verifique a documentação em `SOLUCAO-INTERFACE.md`
2. Use as páginas de diagnóstico integradas
3. Abra uma issue no GitHub

---

**Status do Deploy:** ✅ Código no GitHub | 🚀 Pronto para produção

**Última atualização:** ${new Date().toLocaleDateString('pt-BR')}
