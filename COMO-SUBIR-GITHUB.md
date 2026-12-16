# 🚀 COMO SUBIR AS CORREÇÕES PARA O GITHUB

## ✅ AS CORREÇÕES JÁ ESTÃO COMMITADAS!

Commit criado: `fix: Corrigido integração ElevaPay - aceita customer_name/email/cpf`

---

## 📤 MÉTODO 1: SCRIPT AUTOMÁTICO (MAIS RÁPIDO)

1. **Clique duas vezes no arquivo:** `PUSH-PARA-GITHUB.bat`

2. **Quando pedir credenciais:**
   - Username: `zthiagotrr`
   - Password: **SEU TOKEN DO GITHUB** (não é a senha normal!)

3. Pronto! ✅

---

## 🔑 COMO CRIAR UM TOKEN DO GITHUB (se não tiver)

1. Vá em: https://github.com/settings/tokens
2. Clique em "Generate new token" → "Classic"
3. Dê um nome: "Deploy Programaneww"
4. Marque: `repo` (acesso completo aos repositórios)
5. Clique em "Generate token"
6. **COPIE O TOKEN** (você não verá ele novamente!)
7. Use esse token como "password" no git

---

## 📤 MÉTODO 2: MANUAL NO POWERSHELL

```powershell
# 1. Configure o repositório
git remote set-url origin https://github.com/zthiagotrr/Programaneww.git

# 2. Limpe credenciais antigas
git credential-manager erase https://github.com

# 3. Faça o push
git push origin main --force
```

Quando pedir credenciais:
- Username: `zthiagotrr`
- Password: **SEU TOKEN**

---

## 📤 MÉTODO 3: UPLOAD MANUAL (SE OS OUTROS FALHAREM)

1. Vá em: https://github.com/zthiagotrr/Programaneww

2. Se o repositório estiver vazio:
   - Clique em "uploading an existing file"
   - Arraste TODOS os arquivos desta pasta
   - Clique em "Commit changes"

3. Se já tiver arquivos:
   - Clique em "Add file" → "Upload files"
   - Arraste os arquivos modificados:
     - `api/pix.js`
     - `functions/pix-elevapay.js`
     - `functions/pix.js`
     - `CORRECAO-ELEVAPAY.md`
     - `test-elevapay-agora.js`
   - Escreva a mensagem: "fix: Corrigido ElevaPay"
   - Clique em "Commit changes"

---

## 🎯 ARQUIVOS QUE FORAM MODIFICADOS

✅ **api/pix.js** - Mudado de BSPAY para ElevaPay
✅ **functions/pix-elevapay.js** - Aceita customer_name/email/cpf
✅ **functions/pix.js** - Novo arquivo para Netlify Functions
✅ **CORRECAO-ELEVAPAY.md** - Documentação da correção
✅ **test-elevapay-agora.js** - Script de teste

---

## 🔄 DEPOIS DO PUSH

### Se estiver usando NETLIFY:

O Netlify vai detectar o push automaticamente e fazer deploy!

### Se estiver usando VERCEL:

O Vercel também detecta automaticamente.

### Deploy Manual:

Se não tiver CI/CD configurado, faça deploy manual:
```bash
# No Netlify CLI
netlify deploy --prod

# Ou arraste a pasta no painel do Netlify
```

---

## ✨ VERIFICAR SE FUNCIONOU

Depois do deploy:
1. Acesse sua aplicação
2. Preencha CPF, nome e email
3. Clique em gerar PIX
4. Deve funcionar sem erro! 🎉

---

**Dúvidas?** Execute o script `PUSH-PARA-GITHUB.bat` que é o jeito mais fácil!
