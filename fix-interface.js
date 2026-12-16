/**
 * FIX DA INTERFACE - Solução para problemas de carregamento
 * 
 * Este script detecta e corrige problemas comuns:
 * - React não carregando
 * - Assets bloqueados
 * - Erros de renderização
 * - Div #root vazio
 */

console.log('[FIX] Iniciando diagnóstico da interface...');

// 1. Verificar se o React está carregando
setTimeout(() => {
  const root = document.getElementById('root');
  
  if (!root) {
    console.error('[FIX] ERRO: Elemento #root não encontrado!');
    document.body.innerHTML = `
      <div style="font-family: Arial; padding: 40px; text-align: center;">
        <h1 style="color: #d32f2f;">❌ Erro Fatal</h1>
        <p>O elemento raiz da aplicação não foi encontrado.</p>
        <button onclick="location.reload()" style="padding: 10px 20px; font-size: 16px; cursor: pointer;">
          🔄 Recarregar Página
        </button>
      </div>
    `;
    return;
  }

  // 2. Verificar se o React renderizou algo
  if (root.children.length === 0) {
    console.warn('[FIX] AVISO: React não renderizou nada em #root');
    console.log('[FIX] Aplicando interface de fallback...');
    
    root.innerHTML = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
          <h1 style="margin: 0 0 10px 0;">🏛️ Sistema CNH - Taxa TH</h1>
          <p style="margin: 0;">Interface de Emergência</p>
        </div>

        <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="margin: 0 0 10px 0; color: #856404;">⚠️ Problema Detectado</h2>
          <p style="margin: 0; color: #856404;">
            A interface principal não carregou corretamente. Isto pode ocorrer por:
          </p>
          <ul style="color: #856404; margin: 10px 0;">
            <li>Erro no JavaScript do React</li>
            <li>Assets bloqueados ou não encontrados</li>
            <li>Problema de cache do navegador</li>
            <li>Configuração incorreta</li>
          </ul>
        </div>

        <div style="background: white; border: 1px solid #ddd; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h3 style="margin: 0 0 15px 0;">🔧 Soluções Rápidas</h3>
          <div style="display: grid; gap: 10px;">
            <button onclick="location.reload()" style="padding: 15px; background: #4caf50; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
              🔄 Recarregar Página
            </button>
            <button onclick="clearCacheAndReload()" style="padding: 15px; background: #2196f3; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
              🗑️ Limpar Cache e Recarregar
            </button>
            <button onclick="location.href='/test-interface.html'" style="padding: 15px; background: #ff9800; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
              🧪 Ir para Interface de Teste
            </button>
            <button onclick="location.href='/diagnose.html'" style="padding: 15px; background: #9c27b0; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
              🔍 Executar Diagnóstico Completo
            </button>
          </div>
        </div>

        <div style="background: white; border: 1px solid #ddd; padding: 20px; border-radius: 8px;">
          <h3 style="margin: 0 0 15px 0;">📝 Comandos da API Disponíveis</h3>
          <div style="font-family: 'Courier New', monospace; font-size: 14px;">
            <div style="padding: 10px; background: #f5f5f5; margin: 5px 0; border-left: 3px solid #4caf50;">POST /api/pix</div>
            <div style="padding: 10px; background: #f5f5f5; margin: 5px 0; border-left: 3px solid #2196f3;">GET /api/check-payment</div>
            <div style="padding: 10px; background: #f5f5f5; margin: 5px 0; border-left: 3px solid #ff9800;">POST /api/consulta.php</div>
            <div style="padding: 10px; background: #f5f5f5; margin: 5px 0; border-left: 3px solid #9c27b0;">GET /api/test-bspay</div>
          </div>
        </div>

        <div style="text-align: center; margin-top: 30px; color: #666;">
          <p>Sistema CNH - Taxa TH | v1.0.0</p>
          <p style="font-size: 12px;">Se o problema persistir, entre em contato com o suporte técnico</p>
        </div>
      </div>
    `;

    // Adicionar função de limpar cache
    window.clearCacheAndReload = function() {
      console.log('[FIX] Limpando cache...');
      localStorage.clear();
      sessionStorage.clear();
      
      // Limpar service workers se existirem
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(registrations => {
          for (let registration of registrations) {
            registration.unregister();
          }
        });
      }
      
      // Recarregar forçando bypass do cache
      window.location.href = window.location.href + '?nocache=' + Date.now();
    };

  } else {
    console.log('[FIX] ✅ React renderizou corretamente!');
    console.log('[FIX] Elementos encontrados em #root:', root.children.length);
  }

}, 2000); // Espera 2 segundos para o React carregar

// 3. Monitorar erros JavaScript
window.addEventListener('error', (event) => {
  console.error('[FIX] Erro JavaScript detectado:', event.message);
  console.error('[FIX] Arquivo:', event.filename);
  console.error('[FIX] Linha:', event.lineno);
});

// 4. Monitorar erros de recursos (assets não carregados)
window.addEventListener('error', (event) => {
  if (event.target !== window) {
    console.error('[FIX] Recurso não carregado:', event.target.src || event.target.href);
  }
}, true);

// 5. Log de status de carregamento
window.addEventListener('DOMContentLoaded', () => {
  console.log('[FIX] ✅ DOM carregado');
});

window.addEventListener('load', () => {
  console.log('[FIX] ✅ Página totalmente carregada');
  console.log('[FIX] Assets carregados:', performance.getEntriesByType('resource').length);
});

console.log('[FIX] Script de diagnóstico ativo');
