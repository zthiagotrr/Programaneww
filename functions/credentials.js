/**
 * Arquivo de credenciais
 * Lê as credenciais das variáveis de ambiente
 * Se não encontrar, usa os valores padrão abaixo
 */

module.exports = {
  // BSPAY (Gateway Ativa)
  BSPAY_CLIENT_ID: process.env.BSPAY_CLIENT_ID || "zthiagootr_e22cbe352b0b3e8a",
  BSPAY_CLIENT_SECRET: process.env.BSPAY_CLIENT_SECRET || "dd9d9665fc582fa8fc6ce5600fa1563050dd09ab6140bf4bce54031c617a208b",
  BSPAY_API_BASE: process.env.BSPAY_API_BASE || "https://api.bspay.co",

  PINKPAY_PUBLIC_KEY: process.env.PINKPAY_PUBLIC_KEY || "pinkpay_live_cuNPaUiSrg1eaPKEQkf6KvVlzfqWQGM6",
  PINKPAY_SECRET_KEY: process.env.PINKPAY_SECRET_KEY || "sk_live_qfTv4SoFKCFlzbGuQgkjbGYki0NcIgzM",
  PINKPAY_API_BASE: process.env.PINKPAY_API_BASE || "https://api.pinkpay.me/v1",
  GORILLAPAY_API_KEY: process.env.GORILLAPAY_API_KEY || "sk_live_0HFS4oYJXYINyrzBghW7Id6gnjOtkqW8",
  GORILLAPAY_API_BASE: process.env.GORILLAPAY_API_BASE || "https://api.gorillapay.tech/api/v1/external",
  PINGUPAG_API_KEY: process.env.PINGUPAG_API_KEY || "pingupag_sk_5a4a884661598e034154315cc12ce8e55ebfd026625c057dcf673b7ca7512384",
  SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ldyhodwdhavrgyooukpi.supabase.co/",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkeWhvZHdkaGF2cmd5b291a3BpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NjQxMDUyNCwiZXhwIjoyMTAxOTg2NTI0fQ.JvEtOi46gaL5fAFk8XnUUeEyPTibpC79NwPGMF8SvdY",
  UTMIFY_TOKEN: process.env.UTMIFY_TOKEN || "lzASZob4ldSJJc3jT1LILy9alPxWJgpnPhCh"
};
