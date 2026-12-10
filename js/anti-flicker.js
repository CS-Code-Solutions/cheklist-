/* =========================================================
   ANTI-FOUC / ANTI-PISCADA (ZERO FLICKER)
   Controla exibição imediata entre tela de login e app-shell
========================================================= */
(function () {
  const SESSION_KEY = 'ct_sessao_demo_v1';

  function lerSessao() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem(SESSION_KEY) : null;
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function aplicarEstadoVisual(sessao) {
    const authScreen = document.getElementById('auth-screen');
    const appShell = document.getElementById('app-shell');
    const userDisplay = document.getElementById('user-email-display');

    const logado = Boolean(sessao && sessao.email);

    if (authScreen) {
      authScreen.classList.toggle('hidden', logado);
      authScreen.style.display = logado ? 'none' : 'flex';
    }

    if (appShell) {
      appShell.classList.toggle('hidden', !logado);
      appShell.style.display = logado ? 'flex' : 'none';
    }

    if (userDisplay && logado) {
      userDisplay.textContent = sessao.nome || sessao.email;
    }
  }

  const sessaoInicial = lerSessao();
  const styleTag = document.createElement('style');
  styleTag.id = 'anti-flicker-inline-style';

  if (sessaoInicial && sessaoInicial.email) {
    styleTag.textContent = '#auth-screen{display:none!important}#app-shell{display:flex!important}';
  } else {
    styleTag.textContent = '#auth-screen{display:flex!important}#app-shell{display:none!important}';
  }

  (document.head || document.documentElement).appendChild(styleTag);

  document.addEventListener('DOMContentLoaded', () => {
    const inlineStyle = document.getElementById('anti-flicker-inline-style');
    if (inlineStyle) inlineStyle.remove();
    aplicarEstadoVisual(lerSessao());
  });

  window.AntiFlicker = {
    setLoggedIn(sessao) {
      aplicarEstadoVisual(sessao);
    },
    setLoggedOut() {
      aplicarEstadoVisual(null);
    }
  };
})();
