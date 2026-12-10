/* =========================================================
   COMPRESSORTECH - MOTOR LOCALSTORAGE (DEMO CLIENTE)
========================================================= */

const STORAGE_KEYS = {
  SESSION: 'ct_sessao_demo_v1',
  USERS: 'ct_usuarios_demo_v1',
  ITENS: 'ct_itens_demo_v1',
  COMPRESSORES: 'ct_compressores_demo_v1',
  HISTORICO: 'ct_historico_demo_v1'
};

let modoAuthAtual = 'login';
let estadoChecklist = {};
let itensSelecionadosNoFormCompressor = new Set();
let compressoresSelecionadosNoFormItem = new Set();
let itensNaOS = [];

// =========================================================
// 1. UTILITÁRIOS DE SEGURANÇA, MOEDA E PERSISTÊNCIA LOCAL
// =========================================================
function escaparHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatarMoeda(valor) {
  const num = Number(valor) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function mostrarToast(mensagem, tipo = 'sucesso') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const cores = {
    sucesso: 'bg-emerald-600 text-white',
    erro: 'bg-red-600 text-white',
    aviso: 'bg-amber-500 text-slate-950'
  };

  const toast = document.createElement('div');
  toast.className = `px-4 py-3 rounded-lg shadow-xl text-xs font-bold flex items-center gap-2 transition-all duration-300 ${cores[tipo] || cores.sucesso}`;
  toast.textContent = mensagem;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function lerStorage(chave, fallback) {
  try {
    const raw = window.localStorage ? window.localStorage.getItem(chave) : null;
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function salvarStorage(chave, dados) {
  try {
    if (window.localStorage) {
      window.localStorage.setItem(chave, JSON.stringify(dados));
    }
  } catch (e) {
    console.warn('Falha ao gravar no localStorage:', e);
  }
}

function inicializarBancoDemoSeVazio() {
  const seed = window.COMPRESSOR_TECH_SEED || { itens: [], compressores: [] };
  const itensAtuais = lerStorage(STORAGE_KEYS.ITENS, null);
  const compAtuais = lerStorage(STORAGE_KEYS.COMPRESSORES, null);

  if (!itensAtuais || !Array.isArray(itensAtuais) || itensAtuais.length === 0) {
    salvarStorage(STORAGE_KEYS.ITENS, seed.itens);
  }
  if (!compAtuais || !Array.isArray(compAtuais) || compAtuais.length === 0) {
    salvarStorage(STORAGE_KEYS.COMPRESSORES, seed.compressores);
  }
  if (!lerStorage(STORAGE_KEYS.HISTORICO, null)) {
    salvarStorage(STORAGE_KEYS.HISTORICO, []);
  }
}

function resetarBaseDemo() {
  if (!confirm('Deseja restaurar os itens e compressores originais da demonstração?')) return;
  const seed = window.COMPRESSOR_TECH_SEED || { itens: [], compressores: [] };
  salvarStorage(STORAGE_KEYS.ITENS, seed.itens);
  salvarStorage(STORAGE_KEYS.COMPRESSORES, seed.compressores);
  salvarStorage(STORAGE_KEYS.HISTORICO, []);
  itensNaOS = [];
  fecharFormCompressor();
  fecharFormItem();
  carregarTudoNaInterface();
  mostrarToast('Base de demonstração restaurada com sucesso!');
}

// =========================================================
// 2. AUTENTICAÇÃO LOCAL + INTEGRAÇÃO ANTI-FLICKER
// =========================================================
function alternarModoAuth(modo) {
  modoAuthAtual = modo;
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const campoNome = document.getElementById('campo-nome-wrapper');
  const btnSubmit = document.getElementById('auth-submit-btn');

  if (modo === 'register') {
    tabRegister.className = 'flex-1 py-2 text-sm font-semibold rounded-md bg-white text-emerald-800 shadow-sm transition';
    tabLogin.className = 'flex-1 py-2 text-sm font-semibold rounded-md text-slate-600 hover:text-emerald-800 transition';
    campoNome.classList.remove('hidden');
    btnSubmit.innerHTML = '<i data-lucide="user-plus" class="w-4 h-4"></i><span>Cadastrar e Entrar</span>';
  } else {
    tabLogin.className = 'flex-1 py-2 text-sm font-semibold rounded-md bg-white text-emerald-800 shadow-sm transition';
    tabRegister.className = 'flex-1 py-2 text-sm font-semibold rounded-md text-slate-600 hover:text-emerald-800 transition';
    campoNome.classList.add('hidden');
    btnSubmit.innerHTML = '<i data-lucide="log-in" class="w-4 h-4"></i><span>Acessar Sistema</span>';
  }
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function entrarModoDemo() {
  const sessaoDemo = {
    email: 'demo@compressortech.com.br',
    nome: 'Técnico Demonstração',
    ehAdmin: true
  };

  salvarStorage(STORAGE_KEYS.SESSION, sessaoDemo);

  if (window.AntiFlicker && typeof window.AntiFlicker.setLoggedIn === 'function') {
    window.AntiFlicker.setLoggedIn(sessaoDemo);
  } else {
    const authScreen = document.getElementById('auth-screen');
    const appShell = document.getElementById('app-shell');
    const userDisplay = document.getElementById('user-email-display');
    if (authScreen) {
      authScreen.classList.add('hidden');
      authScreen.style.display = 'none';
    }
    if (appShell) {
      appShell.classList.remove('hidden');
      appShell.style.display = 'flex';
    }
    if (userDisplay) {
      userDisplay.textContent = sessaoDemo.nome;
    }
  }

  try {
    carregarTudoNaInterface();
  } catch (e) {
    console.error('Erro ao carregar interface no modo demo:', e);
  }

  mostrarToast('Bem-vindo ao modo demonstração!');
}

function realizarLogout() {
  try {
    if (window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  } catch (e) {
    console.warn('Falha ao limpar sessão:', e);
  }

  if (window.AntiFlicker && typeof window.AntiFlicker.setLoggedOut === 'function') {
    window.AntiFlicker.setLoggedOut();
  } else {
    const authScreen = document.getElementById('auth-screen');
    const appShell = document.getElementById('app-shell');
    if (authScreen) {
      authScreen.classList.remove('hidden');
      authScreen.style.display = 'flex';
    }
    if (appShell) {
      appShell.classList.add('hidden');
      appShell.style.display = 'none';
    }
  }

  mostrarToast('Sessão encerrada.', 'aviso');
}

function configurarFormularioAuth() {
  const form = document.getElementById('auth-form');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = 'true';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-email').value.trim().toLowerCase();
    const senha = document.getElementById('auth-password').value;
    const nome = document.getElementById('auth-nome').value.trim();

    if (!email || !senha) return;

    const usuarios = lerStorage(STORAGE_KEYS.USERS, []);

    if (modoAuthAtual === 'register') {
      if (usuarios.some(u => u.email === email)) {
        mostrarToast('Este e-mail já está cadastrado localmente.', 'erro');
        return;
      }
      const novoUsuario = {
        email,
        senha,
        nome: nome || email.split('@')[0],
        ehAdmin: true
      };
      usuarios.push(novoUsuario);
      salvarStorage(STORAGE_KEYS.USERS, usuarios);

      const sessao = { email: novoUsuario.email, nome: novoUsuario.nome, ehAdmin: true };
      salvarStorage(STORAGE_KEYS.SESSION, sessao);
      window.AntiFlicker?.setLoggedIn(sessao);
      carregarTudoNaInterface();
      mostrarToast('Conta criada com sucesso!');
    } else {
      const encontrado = usuarios.find(u => u.email === email && u.senha === senha);
      if (!encontrado) {
        mostrarToast('E-mail ou senha inválidos. Use "Criar Conta" ou "Entrar como Técnico Demo".', 'erro');
        return;
      }
      const sessao = { email: encontrado.email, nome: encontrado.nome, ehAdmin: true };
      salvarStorage(STORAGE_KEYS.SESSION, sessao);
      window.AntiFlicker?.setLoggedIn(sessao);
      carregarTudoNaInterface();
      mostrarToast('Login realizado!');
    }
  });
}

// =========================================================
// 3. NAVEGAÇÃO ENTRE ABAS
// =========================================================
function navegarAba(aba) {
  document.querySelectorAll('.tab-view').forEach(sec => sec.classList.add('hidden'));
  const alvo = document.getElementById(`view-${aba}`);
  if (alvo) alvo.classList.remove('hidden');

  document.querySelectorAll('.nav-tab').forEach(btn => {
    const ativo = btn.dataset.tab === aba;
    btn.classList.toggle('active', ativo);
    btn.classList.toggle('border-emerald-400', ativo);
    btn.classList.toggle('text-emerald-400', ativo);
    btn.classList.toggle('border-transparent', !ativo);
    btn.classList.toggle('text-slate-300', !ativo);
  });

  if (aba === 'checklist') popularSelectCompressoresChecklist();
  if (aba === 'os') {
    popularSelectHistoricoOS();
    renderizarFolhaOS();
  }
  if (aba === 'compressores') {
    fecharFormCompressor();
    renderizarListaCompressores();
    renderizarSeletorItensCompressor();
  }
  if (aba === 'itens') {
    fecharFormItem();
    renderizarTabelaItens();
  }
  if (aba === 'historico') renderizarHistorico();
}

// =========================================================
// 4. ABA: CADASTRO GERAL DE ITENS (COM VALOR E VÍNCULO)
// =========================================================
function abrirFormItem(modoEdicao = false) {
  if (!modoEdicao) {
    limparFormItem();
  }
  renderizarSeletorCompressoresItem();
  const painel = document.getElementById('painel-form-item');
  if (painel) {
    painel.classList.remove('hidden');
    painel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  document.getElementById('item-numero')?.focus();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function fecharFormItem() {
  limparFormItem();
  const painel = document.getElementById('painel-form-item');
  if (painel) {
    painel.classList.add('hidden');
  }
}

function renderizarSeletorCompressoresItem() {
  const container = document.getElementById('item-lista-selecao-compressores');
  const countSpan = document.getElementById('item-compressores-vinculados-count');
  const termo = (document.getElementById('item-filtro-compressores')?.value || '').toLowerCase();
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);

  if (countSpan) countSpan.textContent = compressoresSelecionadosNoFormItem.size;
  if (!container) return;

  const filtrados = compressores.filter(c =>
    c.marca.toLowerCase().includes(termo) ||
    c.modelo.toLowerCase().includes(termo) ||
    (c.descricao || '').toLowerCase().includes(termo)
  );

  if (filtrados.length === 0) {
    container.innerHTML = `<p class="p-4 text-xs text-slate-400 text-center">Nenhum compressor cadastrado.</p>`;
    return;
  }

  container.innerHTML = filtrados.map(comp => {
    const marcado = compressoresSelecionadosNoFormItem.has(comp.id);
    return `
      <label class="flex items-center justify-between gap-2 p-2.5 hover:bg-slate-50 cursor-pointer text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <input type="checkbox" ${marcado ? 'checked' : ''}
            onchange="alternarVinculoCompressorNoItem('${escaparHTML(comp.id)}', this.checked)"
            class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 shrink-0" />
          <span class="font-bold uppercase text-emerald-700 shrink-0">${escaparHTML(comp.marca)}</span>
          <span class="text-slate-800 font-semibold truncate">${escaparHTML(comp.modelo)}</span>
          ${comp.descricao ? `<span class="text-slate-400 truncate">• ${escaparHTML(comp.descricao)}</span>` : ''}
        </div>
        <span class="text-slate-500 font-medium shrink-0">${(comp.itensVinculados || []).length} peças</span>
      </label>
    `;
  }).join('');
}

function alternarVinculoCompressorNoItem(compId, marcado) {
  if (marcado) {
    compressoresSelecionadosNoFormItem.add(compId);
  } else {
    compressoresSelecionadosNoFormItem.delete(compId);
  }
  const countSpan = document.getElementById('item-compressores-vinculados-count');
  if (countSpan) countSpan.textContent = compressoresSelecionadosNoFormItem.size;
}

function configurarFormularioItem() {
  const form = document.getElementById('form-item');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = 'true';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const idExistente = document.getElementById('item-id').value;
    const numero = document.getElementById('item-numero').value.trim() || '-';
    const codigo = document.getElementById('item-codigo').value.trim();
    const nome = document.getElementById('item-nome').value.trim();
    const valor = Math.max(0, parseFloat(document.getElementById('item-valor').value) || 0);
    const qtdPadrao = Math.max(1, parseInt(document.getElementById('item-qtd').value, 10) || 1);

    const itens = lerStorage(STORAGE_KEYS.ITENS, []);
    let itemIdFinal = idExistente;

    if (idExistente) {
      const idx = itens.findIndex(i => i.id === idExistente);
      if (idx !== -1) {
        itens[idx] = { ...itens[idx], numero, codigo, nome, valor, qtdPadrao };
      }
      mostrarToast('Item atualizado!');
    } else {
      itemIdFinal = 'item_' + Date.now();
      itens.push({
        id: itemIdFinal,
        numero,
        codigo,
        nome,
        valor,
        qtdPadrao
      });
      mostrarToast('Novo item cadastrado!');
    }

    salvarStorage(STORAGE_KEYS.ITENS, itens);

    const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []).map(comp => {
      const atuais = new Set(comp.itensVinculados || []);
      if (compressoresSelecionadosNoFormItem.has(comp.id)) {
        atuais.add(itemIdFinal);
      } else {
        atuais.delete(itemIdFinal);
      }
      return {
        ...comp,
        itensVinculados: Array.from(atuais)
      };
    });
    salvarStorage(STORAGE_KEYS.COMPRESSORES, compressores);

    fecharFormItem();
    renderizarTabelaItens();
    renderizarListaCompressores();
    renderizarSeletorItensCompressor();
    popularSelectCompressoresChecklist();
  });
}

function editarItem(id) {
  const itens = lerStorage(STORAGE_KEYS.ITENS, []);
  const item = itens.find(i => i.id === id);
  if (!item) return;

  document.getElementById('item-id').value = item.id;
  document.getElementById('item-numero').value = item.numero;
  document.getElementById('item-codigo').value = item.codigo;
  document.getElementById('item-nome').value = item.nome;
  document.getElementById('item-valor').value = (Number(item.valor) || 0).toFixed(2);
  document.getElementById('item-qtd').value = item.qtdPadrao;
  document.getElementById('form-item-titulo').textContent = 'Editar Item / Peça';

  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  compressoresSelecionadosNoFormItem = new Set(
    compressores
      .filter(c => (c.itensVinculados || []).includes(item.id))
      .map(c => c.id)
  );

  abrirFormItem(true);
}

function excluirItem(id) {
  if (!confirm('Excluir este item do catálogo? Ele também será desvinculado dos compressores.')) return;

  const itens = lerStorage(STORAGE_KEYS.ITENS, []).filter(i => i.id !== id);
  salvarStorage(STORAGE_KEYS.ITENS, itens);

  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []).map(c => ({
    ...c,
    itensVinculados: (c.itensVinculados || []).filter(itemId => itemId !== id)
  }));
  salvarStorage(STORAGE_KEYS.COMPRESSORES, compressores);

  if (document.getElementById('item-id')?.value === id) {
    fecharFormItem();
  }

  renderizarTabelaItens();
  renderizarListaCompressores();
  popularSelectCompressoresChecklist();
  mostrarToast('Item excluído.', 'aviso');
}

function limparFormItem() {
  const form = document.getElementById('form-item');
  if (form) form.reset();
  const itemId = document.getElementById('item-id');
  if (itemId) itemId.value = '';
  const itemValor = document.getElementById('item-valor');
  if (itemValor) itemValor.value = '0.00';
  const itemQtd = document.getElementById('item-qtd');
  if (itemQtd) itemQtd.value = 1;
  const filtroComp = document.getElementById('item-filtro-compressores');
  if (filtroComp) filtroComp.value = '';
  const titulo = document.getElementById('form-item-titulo');
  if (titulo) titulo.textContent = 'Cadastrar Novo Item / Peça';

  compressoresSelecionadosNoFormItem.clear();
  renderizarSeletorCompressoresItem();
}

function renderizarTabelaItens() {
  const tbody = document.getElementById('tabela-catalogo-tbody');
  const totalSpan = document.getElementById('total-itens-catalogo');
  const termo = (document.getElementById('busca-catalogo-itens')?.value || '').toLowerCase();
  const itens = lerStorage(STORAGE_KEYS.ITENS, []);
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);

  if (totalSpan) totalSpan.textContent = itens.length;
  if (!tbody) return;

  const filtrados = itens.filter(i =>
    i.numero.toLowerCase().includes(termo) ||
    i.codigo.toLowerCase().includes(termo) ||
    i.nome.toLowerCase().includes(termo)
  );

  if (filtrados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">Nenhum item encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtrados.map(item => {
    const vinculados = compressores.filter(c => (c.itensVinculados || []).includes(item.id));
    const badgeCompressores = vinculados.length > 0
      ? vinculados.map(c => `<span class="inline-block bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded text-[10px] font-semibold mr-1 mb-0.5">${escaparHTML(c.marca)} ${escaparHTML(c.modelo)}</span>`).join('')
      : `<span class="text-[11px] text-slate-400 italic">Nenhum</span>`;

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3 font-mono text-xs font-bold text-slate-600">${escaparHTML(item.numero)}</td>
        <td class="p-3 font-mono text-xs text-emerald-700 font-semibold">${escaparHTML(item.codigo)}</td>
        <td class="p-3 font-medium text-slate-800">${escaparHTML(item.nome)}</td>
        <td class="p-3">${badgeCompressores}</td>
        <td class="p-3 text-right font-semibold text-emerald-700">${formatarMoeda(item.valor)}</td>
        <td class="p-3 text-center font-semibold">${item.qtdPadrao}</td>
        <td class="p-3 text-right space-x-1">
          <button type="button" onclick="editarItem('${escaparHTML(item.id)}')" class="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded" title="Editar">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button type="button" onclick="excluirItem('${escaparHTML(item.id)}')" class="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Excluir">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

// =========================================================
// 5. ABA: CADASTRO DE COMPRESSORES E VÍNCULO DE ITENS
// =========================================================
function abrirFormCompressor(modoEdicao = false) {
  if (!modoEdicao) {
    limparFormCompressor();
  }
  const painel = document.getElementById('painel-form-compressor');
  if (painel) {
    painel.classList.remove('hidden');
    painel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  document.getElementById('comp-marca')?.focus();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function fecharFormCompressor() {
  limparFormCompressor();
  const painel = document.getElementById('painel-form-compressor');
  if (painel) {
    painel.classList.add('hidden');
  }
}

function renderizarSeletorItensCompressor() {
  const container = document.getElementById('comp-lista-selecao-itens');
  const countSpan = document.getElementById('comp-itens-vinculados-count');
  const termo = (document.getElementById('comp-filtro-itens')?.value || '').toLowerCase();
  const itens = lerStorage(STORAGE_KEYS.ITENS, []);

  if (countSpan) countSpan.textContent = itensSelecionadosNoFormCompressor.size;
  if (!container) return;

  const filtrados = itens.filter(i =>
    i.numero.toLowerCase().includes(termo) ||
    i.codigo.toLowerCase().includes(termo) ||
    i.nome.toLowerCase().includes(termo)
  );

  if (filtrados.length === 0) {
    container.innerHTML = `<p class="p-4 text-xs text-slate-400 text-center">Nenhum item cadastrado no catálogo.</p>`;
    return;
  }

  container.innerHTML = filtrados.map(item => {
    const marcado = itensSelecionadosNoFormCompressor.has(item.id);
    return `
      <label class="flex items-center justify-between gap-2 p-2.5 hover:bg-slate-50 cursor-pointer text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <input type="checkbox" ${marcado ? 'checked' : ''}
            onchange="alternarVinculoItemCompressor('${escaparHTML(item.id)}', this.checked)"
            class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 shrink-0" />
          <span class="font-mono font-bold text-slate-500 shrink-0">#${escaparHTML(item.numero)}</span>
          <span class="font-mono text-emerald-700 font-semibold shrink-0">${escaparHTML(item.codigo)}</span>
          <span class="text-slate-800 font-medium truncate">${escaparHTML(item.nome)}</span>
        </div>
        <span class="text-slate-500 font-semibold shrink-0">${formatarMoeda(item.valor)} • Qtd: ${item.qtdPadrao}</span>
      </label>
    `;
  }).join('');
}

function alternarVinculoItemCompressor(itemId, marcado) {
  if (marcado) {
    itensSelecionadosNoFormCompressor.add(itemId);
  } else {
    itensSelecionadosNoFormCompressor.delete(itemId);
  }
  const countSpan = document.getElementById('comp-itens-vinculados-count');
  if (countSpan) countSpan.textContent = itensSelecionadosNoFormCompressor.size;
}

function configurarFormularioCompressor() {
  const form = document.getElementById('form-compressor');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = 'true';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('comp-id').value;
    const marca = document.getElementById('comp-marca').value.trim();
    const modelo = document.getElementById('comp-modelo').value.trim();
    const descricao = document.getElementById('comp-descricao').value.trim();
    const itensVinculados = Array.from(itensSelecionadosNoFormCompressor);

    if (itensVinculados.length === 0) {
      mostrarToast('Selecione pelo menos 1 item utilizado neste compressor.', 'aviso');
      return;
    }

    const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);

    if (id) {
      const idx = compressores.findIndex(c => c.id === id);
      if (idx !== -1) {
        compressores[idx] = { ...compressores[idx], marca, modelo, descricao, itensVinculados };
      }
      mostrarToast('Compressor atualizado!');
    } else {
      compressores.push({
        id: 'comp_' + Date.now(),
        marca,
        modelo,
        descricao,
        itensVinculados
      });
      mostrarToast('Compressor cadastrado com sucesso!');
    }

    salvarStorage(STORAGE_KEYS.COMPRESSORES, compressores);
    fecharFormCompressor();
    renderizarListaCompressores();
    renderizarTabelaItens();
    popularSelectCompressoresChecklist();
  });
}

function editarCompressor(id) {
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  const comp = compressores.find(c => c.id === id);
  if (!comp) return;

  document.getElementById('comp-id').value = comp.id;
  document.getElementById('comp-marca').value = comp.marca;
  document.getElementById('comp-modelo').value = comp.modelo;
  document.getElementById('comp-descricao').value = comp.descricao || '';
  document.getElementById('form-compressor-titulo').textContent = `Editando: ${comp.marca} ${comp.modelo}`;

  itensSelecionadosNoFormCompressor = new Set(comp.itensVinculados || []);
  renderizarSeletorItensCompressor();
  abrirFormCompressor(true);
}

function excluirCompressor(id) {
  if (!confirm('Deseja realmente excluir este compressor?')) return;
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []).filter(c => c.id !== id);
  salvarStorage(STORAGE_KEYS.COMPRESSORES, compressores);

  if (document.getElementById('comp-id')?.value === id) {
    fecharFormCompressor();
  }

  renderizarListaCompressores();
  renderizarTabelaItens();
  popularSelectCompressoresChecklist();
  mostrarToast('Compressor excluído.', 'aviso');
}

function limparFormCompressor() {
  const form = document.getElementById('form-compressor');
  if (form) form.reset();
  const compId = document.getElementById('comp-id');
  if (compId) compId.value = '';
  const titulo = document.getElementById('form-compressor-titulo');
  if (titulo) titulo.textContent = 'Cadastrar Novo Compressor';
  itensSelecionadosNoFormCompressor.clear();
  renderizarSeletorItensCompressor();
}

function renderizarListaCompressores() {
  const container = document.getElementById('lista-compressores-cards');
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  if (!container) return;

  if (compressores.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400">Nenhum compressor cadastrado.</p>`;
    return;
  }

  container.innerHTML = compressores.map(c => `
    <div class="p-4 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">${escaparHTML(c.marca)}</span>
        <h3 class="font-bold text-slate-900 text-sm truncate">${escaparHTML(c.modelo)}</h3>
        <p class="text-xs text-slate-500 truncate">${escaparHTML(c.descricao || 'Sem descrição adicional')}</p>
        <span class="inline-block mt-1.5 text-[11px] font-semibold bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700">
          ${(c.itensVinculados || []).length} peças vinculadas
        </span>
      </div>
      <div class="flex flex-col gap-1.5 shrink-0">
        <button type="button" onclick="editarCompressor('${escaparHTML(c.id)}')"
          class="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 rounded text-xs font-semibold">
          Editar
        </button>
        <button type="button" onclick="excluirCompressor('${escaparHTML(c.id)}')"
          class="px-3 py-1.5 bg-white hover:bg-red-50 text-red-600 border border-slate-200 rounded text-xs font-semibold">
          Excluir
        </button>
      </div>
    </div>
  `).join('');
}

// =========================================================
// 6. ABA: GERAR CHECKLIST & IMPRESSÃO A4
// =========================================================
function popularSelectCompressoresChecklist() {
  const select = document.getElementById('checklist-compressor-select');
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  if (!select) return;

  const valorAnterior = select.value;
  select.innerHTML = compressores.map(c => `
    <option value="${escaparHTML(c.id)}">${escaparHTML(c.marca)} - ${escaparHTML(c.modelo)} (${(c.itensVinculados || []).length} itens)</option>
  `).join('');

  if (valorAnterior && compressores.some(c => c.id === valorAnterior)) {
    select.value = valorAnterior;
  }

  carregarItensDoCompressorChecklist();
}

function carregarItensDoCompressorChecklist() {
  const select = document.getElementById('checklist-compressor-select');
  const compId = select?.value;
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  const todosItens = lerStorage(STORAGE_KEYS.ITENS, []);
  const comp = compressores.find(c => c.id === compId);

  estadoChecklist = {};

  if (comp) {
    (comp.itensVinculados || []).forEach(itemId => {
      const itemObj = todosItens.find(i => i.id === itemId);
      if (itemObj) {
        estadoChecklist[itemId] = {
          marcado: false,
          qtd: itemObj.qtdPadrao || 1
        };
      }
    });
  }

  atualizarCabecalhoImpressao();
  renderizarTabelaSelecaoChecklist();
  renderizarFolhaImpressao();
}

function atualizarCabecalhoImpressao() {
  const select = document.getElementById('checklist-compressor-select');
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  const comp = compressores.find(c => c.id === select?.value);

  const cliente = document.getElementById('checklist-cliente')?.value.trim() || 'Não informado';
  const os = document.getElementById('checklist-os')?.value.trim() || '—';

  const tituloEl = document.getElementById('print-compressor-titulo');
  const subtituloEl = document.getElementById('print-compressor-subtitulo');
  const clienteEl = document.getElementById('print-cliente-nome');
  const osEl = document.getElementById('print-os-badge');
  const dataEl = document.getElementById('print-data-atual');

  if (tituloEl) tituloEl.textContent = comp ? `${comp.marca} ${comp.modelo}` : 'Nenhum compressor selecionado';
  if (subtituloEl) subtituloEl.textContent = comp?.descricao || '';
  if (clienteEl) clienteEl.textContent = cliente;
  if (osEl) osEl.textContent = `O.S.: ${os}`;
  if (dataEl) dataEl.textContent = new Date().toLocaleDateString('pt-BR');
}

function renderizarTabelaSelecaoChecklist() {
  const tbody = document.getElementById('checklist-itens-tbody');
  const termo = (document.getElementById('checklist-busca-item')?.value || '').toLowerCase();
  const todosItens = lerStorage(STORAGE_KEYS.ITENS, []);
  if (!tbody) return;

  const idsVinculados = Object.keys(estadoChecklist);
  const itensDoCompressor = idsVinculados
    .map(id => todosItens.find(i => i.id === id))
    .filter(Boolean)
    .filter(i =>
      i.numero.toLowerCase().includes(termo) ||
      i.codigo.toLowerCase().includes(termo) ||
      i.nome.toLowerCase().includes(termo)
    );

  if (itensDoCompressor.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">Nenhuma peça vinculada encontrada para este filtro.</td></tr>`;
    return;
  }

  tbody.innerHTML = itensDoCompressor.map(item => {
    const st = estadoChecklist[item.id] || { marcado: false, qtd: item.qtdPadrao || 1 };
    const valorUnit = Number(item.valor) || 0;
    const subtotal = valorUnit * st.qtd;
    return `
      <tr class="${st.marcado ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}">
        <td class="p-2.5 text-center">
          <input type="checkbox" ${st.marcado ? 'checked' : ''}
            onchange="alternarItemChecklist('${escaparHTML(item.id)}', this.checked)"
            class="w-4 h-4 rounded text-emerald-600 cursor-pointer" />
        </td>
        <td class="p-2.5 font-mono text-xs font-bold text-slate-600">${escaparHTML(item.numero)}</td>
        <td class="p-2.5 font-mono text-xs text-emerald-700 font-semibold">${escaparHTML(item.codigo)}</td>
        <td class="p-2.5 font-medium text-slate-800">${escaparHTML(item.nome)}</td>
        <td class="p-2.5 text-right font-mono text-xs text-slate-600">${formatarMoeda(valorUnit)}</td>
        <td class="p-2.5 text-center">
          <input type="number" min="1" value="${st.qtd}"
            onchange="alterarQtdChecklist('${escaparHTML(item.id)}', this.value)"
            class="w-16 px-2 py-1 text-center border border-slate-300 rounded text-xs font-semibold" />
        </td>
        <td class="p-2.5 text-right font-mono text-xs font-bold text-slate-800">${formatarMoeda(subtotal)}</td>
      </tr>
    `;
  }).join('');
}

function alternarItemChecklist(itemId, marcado) {
  if (!estadoChecklist[itemId]) return;
  estadoChecklist[itemId].marcado = marcado;
  renderizarTabelaSelecaoChecklist();
  renderizarFolhaImpressao();
}

function alterarQtdChecklist(itemId, novaQtd) {
  if (!estadoChecklist[itemId]) return;
  estadoChecklist[itemId].qtd = Math.max(1, parseInt(novaQtd, 10) || 1);
  renderizarTabelaSelecaoChecklist();
  renderizarFolhaImpressao();
}

function selecionarTodosChecklist(marcar) {
  Object.keys(estadoChecklist).forEach(id => {
    estadoChecklist[id].marcado = marcar;
  });
  renderizarTabelaSelecaoChecklist();
  renderizarFolhaImpressao();
}

function obterItensMarcadosChecklist() {
  const todosItens = lerStorage(STORAGE_KEYS.ITENS, []);
  return Object.entries(estadoChecklist)
    .filter(([, st]) => st.marcado)
    .map(([id, st]) => {
      const item = todosItens.find(i => i.id === id);
      if (!item) return null;
      const valorUnit = Number(item.valor) || 0;
      return {
        id: item.id,
        numero: item.numero,
        codigo: item.codigo,
        nome: item.nome,
        qtd: st.qtd,
        valor: valorUnit,
        subtotal: valorUnit * st.qtd
      };
    })
    .filter(Boolean);
}

function renderizarFolhaImpressao() {
  const tbody = document.getElementById('print-checklist-tbody');
  const contadorSelecao = document.getElementById('checklist-contador-selecionados');
  const valorTotalBadge = document.getElementById('checklist-valor-total-badge');
  const totalImpressao = document.getElementById('print-total-itens');
  const valorTotalImpressao = document.getElementById('print-valor-total');
  const selecionados = obterItensMarcadosChecklist();

  const somaTotal = selecionados.reduce((acc, item) => acc + item.subtotal, 0);

  if (contadorSelecao) contadorSelecao.textContent = selecionados.length;
  if (valorTotalBadge) valorTotalBadge.textContent = formatarMoeda(somaTotal);
  if (totalImpressao) totalImpressao.textContent = selecionados.length;
  if (valorTotalImpressao) valorTotalImpressao.textContent = formatarMoeda(somaTotal);
  if (!tbody) return;

  if (selecionados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400">Nenhum item marcado acima para gerar o checklist.</td></tr>`;
    return;
  }

  tbody.innerHTML =
    selecionados.map(item => `
      <tr>
        <td class="p-2 border-r border-slate-300 text-center">
          <span class="inline-block w-4 h-4 border border-slate-700 rounded-sm"></span>
        </td>
        <td class="p-2 border-r border-slate-300 text-center font-mono font-bold">${escaparHTML(item.numero)}</td>
        <td class="p-2 border-r border-slate-300 font-mono font-semibold">${escaparHTML(item.codigo)}</td>
        <td class="p-2 border-r border-slate-300">${escaparHTML(item.nome)}</td>
        <td class="p-2 border-r border-slate-300 text-center font-bold">${String(item.qtd).padStart(2, '0')}</td>
        <td class="p-2 border-r border-slate-300 text-right font-mono">${formatarMoeda(item.valor)}</td>
        <td class="p-2 text-right font-mono font-bold">${formatarMoeda(item.subtotal)}</td>
      </tr>
    `).join('') +
    `
      <tr class="bg-slate-100 font-extrabold text-slate-900 border-t-2 border-slate-500">
        <td colspan="6" class="p-2 text-right uppercase text-xs border-r border-slate-300">Total Estimado das Peças:</td>
        <td class="p-2 text-right font-mono">${formatarMoeda(somaTotal)}</td>
      </tr>
    `;
}

function salvarEImprimirChecklist() {
  const select = document.getElementById('checklist-compressor-select');
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  const comp = compressores.find(c => c.id === select?.value);
  const selecionados = obterItensMarcadosChecklist();

  if (!comp || selecionados.length === 0) {
    mostrarToast('Selecione pelo menos 1 peça antes de gerar e imprimir o checklist.', 'aviso');
    return;
  }

  const valorTotal = selecionados.reduce((acc, i) => acc + i.subtotal, 0);

  const historico = lerStorage(STORAGE_KEYS.HISTORICO, []);
  historico.unshift({
    id: 'hist_' + Date.now(),
    data: new Date().toLocaleString('pt-BR'),
    compressorId: comp.id,
    compressorTitulo: `${comp.marca} ${comp.modelo}`,
    marca: comp.marca,
    modelo: comp.modelo,
    cliente: document.getElementById('checklist-cliente')?.value.trim() || 'Não informado',
    os: document.getElementById('checklist-os')?.value.trim() || '—',
    valorTotal,
    itens: selecionados
  });
  salvarStorage(STORAGE_KEYS.HISTORICO, historico);
  popularSelectHistoricoOS();

  atualizarCabecalhoImpressao();
  renderizarFolhaImpressao();
  document.body.classList.add('printing-checklist');
  window.print();
  document.body.classList.remove('printing-checklist');
}

// =========================================================
// 7. ABA: GERAR ORDEM DE SERVIÇO (HISTÓRICO + VALORES)
// =========================================================
function popularSelectHistoricoOS() {
  const select = document.getElementById('os-historico-select');
  if (!select) return;

  const historico = lerStorage(STORAGE_KEYS.HISTORICO, []);
  const valorAnterior = select.value;

  if (historico.length === 0) {
    select.innerHTML = `<option value="">— Nenhum checklist salvo no histórico ainda —</option>`;
    return;
  }

  select.innerHTML =
    `<option value="">— Selecione um checklist salvo no histórico —</option>` +
    historico.map(reg => {
      const total = reg.valorTotal ?? (reg.itens || []).reduce((acc, i) => acc + (Number(i.valor) || 0) * i.qtd, 0);
      return `
        <option value="${escaparHTML(reg.id)}">
          ${escaparHTML(reg.compressorTitulo)} | Cliente: ${escaparHTML(reg.cliente)} | O.S.: ${escaparHTML(reg.os)} (${reg.itens.length} itens - ${formatarMoeda(total)}) - ${escaparHTML(reg.data)}
        </option>
      `;
    }).join('');

  if (valorAnterior && historico.some(h => h.id === valorAnterior)) {
    select.value = valorAnterior;
  }
}

function carregarChecklistHistoricoNaOS() {
  const select = document.getElementById('os-historico-select');
  const histId = select?.value;
  if (!histId) {
    mostrarToast('Selecione um checklist salvo na lista antes de carregar.', 'aviso');
    return;
  }

  const historico = lerStorage(STORAGE_KEYS.HISTORICO, []);
  const reg = historico.find(h => h.id === histId);
  if (!reg) return;

  if (reg.marca) document.getElementById('os-obj-marca').value = reg.marca;
  if (reg.modelo) document.getElementById('os-obj-modelo').value = reg.modelo;
  if (!reg.marca && !reg.modelo && reg.compressorTitulo) {
    document.getElementById('os-obj-modelo').value = reg.compressorTitulo;
  }

  if (reg.cliente && reg.cliente !== 'Não informado') {
    document.getElementById('os-cliente-nome').value = reg.cliente;
  }
  if (reg.os && reg.os !== '—') {
    document.getElementById('os-numero').value = reg.os;
  }

  itensNaOS = (reg.itens || []).map(i => {
    const val = Number(i.valor) || 0;
    return { ...i, valor: val, subtotal: val * i.qtd };
  });
  renderizarFolhaOS();
  mostrarToast(`Checklist "${reg.compressorTitulo}" carregado na Ordem de Serviço!`);
}

function enviarChecklistParaOS() {
  const selecionados = obterItensMarcadosChecklist();
  if (selecionados.length === 0) {
    mostrarToast('Marque pelo menos 1 item no checklist antes de enviar para a O.S.', 'aviso');
    return;
  }

  const select = document.getElementById('checklist-compressor-select');
  const compressores = lerStorage(STORAGE_KEYS.COMPRESSORES, []);
  const comp = compressores.find(c => c.id === select?.value);
  const clienteChecklist = document.getElementById('checklist-cliente')?.value.trim();
  const osChecklist = document.getElementById('checklist-os')?.value.trim();

  if (comp) {
    document.getElementById('os-obj-marca').value = comp.marca;
    document.getElementById('os-obj-modelo').value = comp.modelo;
  }
  if (clienteChecklist) {
    document.getElementById('os-cliente-nome').value = clienteChecklist;
  }
  if (osChecklist) {
    document.getElementById('os-numero').value = osChecklist;
  }

  itensNaOS = selecionados.map(i => ({ ...i }));
  navegarAba('os');
  renderizarFolhaOS();
  mostrarToast(`${itensNaOS.length} item(ns) enviado(s) para a Ordem de Serviço!`);
}

function sincronizarItensChecklistNaOS() {
  const selecionados = obterItensMarcadosChecklist();
  if (selecionados.length === 0) {
    mostrarToast('Nenhum item marcado no checklist atual. Você também pode selecionar um salvo do histórico.', 'aviso');
    return;
  }
  itensNaOS = selecionados.map(i => ({ ...i }));
  renderizarFolhaOS();
  mostrarToast('Itens do checklist atualizados na O.S.!');
}

function renderizarFolhaOS() {
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '—';
  };

  setText('os-view-emitente-nome', document.getElementById('os-emitente-nome')?.value.trim());
  setText('os-view-emitente-doc', document.getElementById('os-emitente-doc')?.value.trim());
  setText('os-view-emitente-contato', document.getElementById('os-emitente-contato')?.value.trim());
  setText('os-view-numero', document.getElementById('os-numero')?.value.trim());

  setText('os-view-cliente-nome', document.getElementById('os-cliente-nome')?.value.trim());
  setText('os-view-cliente-email', document.getElementById('os-cliente-email')?.value.trim());

  const dataChamadoRaw = document.getElementById('os-data-chamado')?.value;
  const dataChamadoFormatada = dataChamadoRaw
    ? new Date(dataChamadoRaw + 'T12:00:00').toLocaleDateString('pt-BR')
    : '—';
  setText('os-view-data-chamado', dataChamadoFormatada);

  setText('os-view-cliente-endereco', document.getElementById('os-cliente-endereco')?.value.trim());
  setText('os-view-cliente-fone', document.getElementById('os-cliente-fone')?.value.trim());
  setText('os-view-cliente-doc', document.getElementById('os-cliente-doc')?.value.trim());

  setText('os-view-tipo-atendimento', document.getElementById('os-tipo-atendimento')?.value.trim() || 'BANCADA');
  setText('os-view-atendente', document.getElementById('os-atendente')?.value.trim());
  setText('os-view-tempo-hora', document.getElementById('os-tempo-hora')?.value.trim());
  setText('os-view-datas-exec-entrega', document.getElementById('os-datas-exec-entrega')?.value.trim());

  setText('os-view-obj-descricao', document.getElementById('os-obj-descricao')?.value.trim() || 'COMPRESSOR DE AR');
  setText('os-view-obj-marca', document.getElementById('os-obj-marca')?.value.trim());
  setText('os-view-obj-modelo', document.getElementById('os-obj-modelo')?.value.trim());
  setText('os-view-obj-acessorios', document.getElementById('os-obj-acessorios')?.value.trim());
  setText('os-view-obj-serie', document.getElementById('os-obj-serie')?.value.trim());
  setText('os-view-obj-problema', document.getElementById('os-obj-problema')?.value.trim());

  const garantia = document.getElementById('os-obj-garantia')?.value.trim();
  const controle = document.getElementById('os-obj-controle')?.value.trim();
  const resumoGarantiaControle = [garantia, controle ? `Controle: ${controle}` : ''].filter(Boolean).join(' | ');
  setText('os-view-obj-garantia-controle', resumoGarantiaControle);

  setText('os-view-pagamento', document.getElementById('os-pagamento')?.value.trim());

  const totalPecas = itensNaOS.reduce((acc, i) => acc + (Number(i.valor) || 0) * i.qtd, 0);
  const totalServicos = Math.max(0, parseFloat(document.getElementById('os-total-servicos')?.value) || 0);
  const descontos = Math.max(0, parseFloat(document.getElementById('os-descontos')?.value) || 0);
  const totalOrdem = Math.max(0, totalPecas + totalServicos - descontos);

  const inputTotalPecas = document.getElementById('os-total-pecas');
  if (inputTotalPecas) inputTotalPecas.value = formatarMoeda(totalPecas);

  setText('os-view-descontos', formatarMoeda(descontos));
  setText('os-view-total-pecas', formatarMoeda(totalPecas));
  setText('os-view-total-servicos', formatarMoeda(totalServicos));
  setText('os-view-total-ordem', formatarMoeda(totalOrdem));

  const listaContainer = document.getElementById('os-view-lista-itens');
  const qtdBadge = document.getElementById('os-view-qtd-itens');
  if (qtdBadge) qtdBadge.textContent = `${itensNaOS.length} item(ns)`;

  if (!listaContainer) return;

  if (itensNaOS.length === 0) {
    listaContainer.innerHTML = `<p class="text-slate-400 italic text-[11px]">Nenhum item do checklist selecionado ainda. Selecione um checklist salvo acima ou marque itens na aba "Gerar Checklist".</p>`;
    return;
  }

  listaContainer.innerHTML = itensNaOS.map(item => {
    const valUnit = Number(item.valor) || 0;
    const sub = valUnit * item.qtd;
    return `
      <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-dotted border-slate-300 pb-1">
        <span class="min-w-0 break-words">
          <strong>${String(item.qtd).padStart(2, '0')}</strong> - ${escaparHTML(item.nome)}
          <span class="text-slate-500 text-[11px]">(${escaparHTML(item.codigo)})</span>
        </span>
        <span class="font-bold text-slate-800 whitespace-nowrap">
          ${valUnit > 0 ? `${formatarMoeda(valUnit)} un. = ${formatarMoeda(sub)}` : escaparHTML(item.codigo)}
        </span>
      </div>
    `;
  }).join('');
}

function imprimirOrdemServico() {
  renderizarFolhaOS();
  document.body.classList.add('printing-os');
  window.print();
  document.body.classList.remove('printing-os');
}

// =========================================================
// 8. HISTÓRICO
// =========================================================
function renderizarHistorico() {
  const container = document.getElementById('lista-historico-container');
  const historico = lerStorage(STORAGE_KEYS.HISTORICO, []);
  if (!container) return;

  if (historico.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400">Nenhum checklist salvo ainda.</p>`;
    return;
  }

  container.innerHTML = historico.map(reg => {
    const total = reg.valorTotal ?? (reg.itens || []).reduce((acc, i) => acc + (Number(i.valor) || 0) * i.qtd, 0);
    return `
      <div class="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>${escaparHTML(reg.data)}</span>
            <span>•</span>
            <span class="font-bold text-slate-700">O.S.: ${escaparHTML(reg.os)}</span>
          </div>
          <h3 class="font-bold text-slate-900 text-sm mt-0.5 truncate">${escaparHTML(reg.compressorTitulo)}</h3>
          <p class="text-xs text-slate-600">
            Cliente: ${escaparHTML(reg.cliente)} |
            <strong>${reg.itens.length} peças</strong> |
            <strong class="text-emerald-700">${formatarMoeda(total)}</strong>
          </p>
        </div>
        <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 shrink-0">
          <button type="button" onclick="reabrirChecklistHistorico('${escaparHTML(reg.id)}', false)"
            class="px-3 py-2 sm:py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg text-center">
            Carregar Checklist
          </button>
          <button type="button" onclick="reabrirChecklistHistorico('${escaparHTML(reg.id)}', true)"
            class="px-3 py-2 sm:py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold rounded-lg text-center">
            Enviar para O.S.
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function reabrirChecklistHistorico(histId, mandarParaOS = false) {
  const historico = lerStorage(STORAGE_KEYS.HISTORICO, []);
  const reg = historico.find(h => h.id === histId);
  if (!reg) return;

  navegarAba('checklist');
  const select = document.getElementById('checklist-compressor-select');
  if (select) {
    select.value = reg.compressorId;
    carregarItensDoCompressorChecklist();
  }

  document.getElementById('checklist-cliente').value = reg.cliente === 'Não informado' ? '' : reg.cliente;
  document.getElementById('checklist-os').value = reg.os === '—' ? '' : reg.os;

  Object.keys(estadoChecklist).forEach(id => {
    estadoChecklist[id].marcado = false;
  });

  reg.itens.forEach(itemSalvo => {
    if (estadoChecklist[itemSalvo.id]) {
      estadoChecklist[itemSalvo.id].marcado = true;
      estadoChecklist[itemSalvo.id].qtd = itemSalvo.qtd;
    }
  });

  atualizarCabecalhoImpressao();
  renderizarTabelaSelecaoChecklist();
  renderizarFolhaImpressao();

  if (mandarParaOS) {
    enviarChecklistParaOS();
  } else {
    mostrarToast('Checklist carregado na folha A4!');
  }
}

// =========================================================
// 9. INICIALIZAÇÃO DO SISTEMA
// =========================================================
function carregarTudoNaInterface() {
  inicializarBancoDemoSeVazio();
  renderizarTabelaItens();
  renderizarListaCompressores();
  renderizarSeletorItensCompressor();
  renderizarSeletorCompressoresItem();
  popularSelectCompressoresChecklist();
  popularSelectHistoricoOS();
  renderizarFolhaOS();
  renderizarHistorico();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  configurarFormularioAuth();
  configurarFormularioItem();
  configurarFormularioCompressor();
  carregarTudoNaInterface();
});
