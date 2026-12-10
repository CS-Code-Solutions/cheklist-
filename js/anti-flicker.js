(function () {
  const SESSION_KEY = 'ct_sessao_demo_v1';
  const LOGO_PATH = 'klogo.png';
  const root = document.documentElement;
  let isRevealed = false;

  let sessao = null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) sessao = JSON.parse(raw);
  } catch (e) {
    sessao = null;
  }

  const style = document.createElement('style');
  style.id = 'anti-flicker-style';
  style.textContent = `
    html.af-auth-true #auth-screen { display: none !important; }
    html.af-auth-true #app-shell { display: flex !important; }
    html.af-auth-false #auth-screen { display: flex !important; }
    html.af-auth-false #app-shell { display: none !important; }
    html.af-not-admin .admin-only-item { display: none !important; }
    html.af-locked body { opacity: 0 !important; visibility: hidden !important; }
    img.logo-brand { object-fit: contain; }
  `;
  document.head.appendChild(style);

  if (sessao && sessao.email) {
    root.classList.add('af-auth-true');
    root.classList.add(sessao.ehAdmin !== false ? 'af-is-admin' : 'af-not-admin');
    isRevealed = true;

    const hidratarCabecalho = () => {
      const elEmail = document.getElementById('user-email-display');
      if (elEmail && elEmail.textContent !== sessao.nome) {
        elEmail.textContent = sessao.nome || sessao.email;
      }
    };

    const observer = new MutationObserver(() => {
      hidratarCabecalho();
      if (document.getElementById('user-email-display')) {
        observer.disconnect();
      }
    });
    observer.observe(root, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', () => {
      hidratarCabecalho();
      observer.disconnect();
    });
  } else {
    root.classList.add('af-auth-false');
    isRevealed = true;
  }

  const aplicarLogos = () => {
    document.querySelectorAll('img.logo-brand').forEach((img) => {
      if (!img.getAttribute('src')) {
        img.setAttribute('src', LOGO_PATH);
      }
    });
  };

  const logoObserver = new MutationObserver(aplicarLogos);
  logoObserver.observe(root, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => {
    aplicarLogos();
    logoObserver.disconnect();
  });

  window.AntiFlicker = {
    setLoggedIn(usuario) {
      root.classList.remove('af-auth-false', 'af-locked');
      root.classList.add('af-auth-true');
      root.classList.toggle('af-is-admin', usuario?.ehAdmin !== false);
      root.classList.toggle('af-not-admin', usuario?.ehAdmin === false);
      const elEmail = document.getElementById('user-email-display');
      if (elEmail && usuario) {
        elEmail.textContent = usuario.nome || usuario.email;
      }
      aplicarLogos();
    },
    setLoggedOut() {
      root.classList.remove('af-auth-true', 'af-is-admin', 'af-not-admin', 'af-locked');
      root.classList.add('af-auth-false');
      aplicarLogos();
    },
    isReady: () => isRevealed
  };
})();
