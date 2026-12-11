/* Arranque: sesión por rol (?demo=tecnico|dueno), navegación por hash, tema y atajos */
(function () {
  const SC = (window.SC = window.SC || {});
  SC.vistas = SC.vistas || {};
  const esc = SC.ui.esc, icon = SC.icon;

  const ROLES = {
    tecnico: { usuario: 'U1', etiqueta: 'Técnico', nav: ['cotizar', 'cotizaciones', 'instalaciones', 'catalogo'], extra: ['doc'], inicio: 'cotizar' },
    dueno: { usuario: 'U2', etiqueta: 'Dueña', nav: ['inicio', 'cotizar', 'cotizaciones', 'instalaciones', 'clientes', 'materiales', 'catalogo', 'reportes', 'ajustes'], extra: ['doc'], inicio: 'inicio' }
  };
  SC.ROLES = ROLES;
  SC.plan = SC.planes.planActual();
  /* Los planes solo limitan el demo: con cuenta real (correo y contraseña) se ve todo */
  const habilitada = v => { if (SC.sesion && SC.sesion.nube) return true; const m = SC.planes.VISTA_MOD[v]; return !m || SC.plan.mods.includes(m); };
  SC.tieneModulo = m => (SC.sesion && SC.sesion.nube) || SC.plan.mods.includes(m);

  function tema(t) {
    if (t) localStorage.setItem('slc-tema', t);
    const v = localStorage.getItem('slc-tema') || 'light';
    document.documentElement.dataset.theme = v;
    const b = document.getElementById('btn-tema');
    if (b) { b.innerHTML = icon(v === 'dark' ? 'sun' : 'moon'); b.setAttribute('aria-label', v === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro'); }
  }

  function rolInicial() {
    const q = new URLSearchParams(location.search).get('demo');
    if (q && ROLES[q]) { sessionStorage.setItem('slc-rol', q); return q; }
    return sessionStorage.getItem('slc-rol');
  }

  function iniciarSesion(rol, cuenta) {
    const u = cuenta || SC.store.usuario(ROLES[rol].usuario);
    SC.sesion = { rol, usuarioId: u.id, nombre: u.nombre, cargo: u.cargo, dueno: rol === 'dueno', nube: !!cuenta };
    document.body.dataset.rol = rol;
    document.body.dataset.modo = cuenta ? 'nube' : 'demo';
    pintarAviso();
  }

  /* Línea bajo el título: en demo invita a iniciar sesión; con cuenta muestra la empresa y si se guardó */
  function pintarAviso() {
    const a = document.getElementById('demo-aviso');
    const s = SC.sesion;
    if (s && s.nube) {
      const e = SC.store.db.empresa;
      a.innerHTML = '<span id="nube-estado" data-estado="ok">Guardado en la nube</span> · ' + esc(e.nombre) +
        (s.dueno ? ' · Código para tus técnicos: <b class="num">' + esc(e.codigo) + '</b>' : '');
    } else {
      a.innerHTML = '<span>Demo con datos ficticios · envío por WhatsApp simulado · precios de referencia de Lima</span>' +
        '<button type="button" class="btn btn-primary btn-sm" data-login>' + icon('user') + 'Iniciar sesión</button>';
      a.querySelector('[data-login]').onclick = () => { salirDemo(); mostrarLogin('entrar'); };
    }
    document.getElementById('btn-salir').textContent = s && s.nube ? 'Cerrar sesión' : 'Cambiar de rol';
  }

  function puede(vista) { const r = SC.sesion && ROLES[SC.sesion.rol]; return !!r && (r.nav.includes(vista) || r.extra.includes(vista)) && habilitada(vista); }
  SC.puede = puede;

  function pintarNav() {
    const r = ROLES[SC.sesion.rol];
    document.getElementById('nav').innerHTML = r.nav.map(v => {
      const d = SC.vistas[v];
      if (!d) return '';
      const bloq = !habilitada(v);
      const badge = !bloq && d.badge ? d.badge() : 0;
      return '<a href="#/' + v + '" data-v="' + v + '"' + (bloq ? ' class="bloq" title="Disponible en el plan ' + esc(SC.planes.planDe(SC.planes.VISTA_MOD[v]).nombre) + '"' : '') + '>' + icon(d.icono) + '<span>' + esc(d.menu || d.titulo) + '</span>' + (bloq ? icon('lock') : badge ? '<em class="num" aria-label="' + badge + ' pendientes">' + badge + '</em>' : '') + '</a>';
    }).join('');
    const tb = document.getElementById('tabbar');
    const prim = r.nav.filter(habilitada).slice(0, 4);
    tb.innerHTML = prim.map(v => { const d = SC.vistas[v]; return '<a href="#/' + v + '" data-v="' + v + '">' + icon(d.icono) + '<span>' + esc(d.corto || d.menu || d.titulo) + '</span></a>'; }).join('') +
      '<button type="button" id="tab-mas">' + icon('menu') + '<span>Más</span></button>';
    document.getElementById('tab-mas').onclick = abrirMas;
    const u = SC.sesion;
    const pill = document.getElementById('plan-pill');
    pill.hidden = !!u.nube;
    if (!u.nube) pill.innerHTML = icon('box') + '<span>Plan ' + esc(SC.plan.nombre) + '</span>';
    document.getElementById('side-user').innerHTML = SC.ui.avatar(u.nombre) + '<div><b>' + esc(SC.ui.nombreCorto(u.nombre)) + '</b><span>' + esc(u.cargo) + '</span></div>';
  }

  function abrirMas() {
    const r = ROLES[SC.sesion.rol];
    const p = SC.ui.panel('<div class="panel-h"><h2>Menú</h2><button class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div><div class="panel-c mas-menu">' +
      r.nav.map(v => { const d = SC.vistas[v]; return '<a href="#/' + v + '" data-close>' + icon(d.icono) + esc(d.menu || d.titulo) + (habilitada(v) ? '' : icon('lock')) + '</a>'; }).join('') +
      '<hr><a href="#" data-cambiar>' + icon('swap') + (SC.sesion.nube ? 'Cerrar sesión' : 'Cambiar de rol') + '</a><a href="web.html">' + icon('arrowL') + 'Ver la web del negocio</a><a href="index.html#planes">' + icon('box') + 'Ver los planes</a></div>');
    p.querySelector('[data-cambiar]').onclick = e => { e.preventDefault(); SC.ui.cerrarPanel(); salir(); };
  }

  function ruta() {
    const h = location.hash.replace(/^#\/?/, '');
    const [v, qs] = h.split('?');
    return { vista: v, params: new URLSearchParams(qs || '') };
  }
  SC.ir = (v, params) => { location.hash = '#/' + v + (params ? '?' + new URLSearchParams(params) : ''); };

  /* Módulo fuera del plan (solo en el demo): qué hace y cómo probarlo */
  function renderBloqueada(el, v) {
    const m = SC.planes.VISTA_MOD[v], mod = SC.planes.MODULOS[m], plan = SC.planes.planDe(m);
    const claveP = Object.keys(SC.planes.PLANES).find(k => SC.planes.PLANES[k] === plan);
    const msg = encodeURIComponent('Hola, quiero cotizar SecurityLifeCam con el módulo "' + mod.nombre + '".');
    el.innerHTML = '<div class="bloqueo">' + icon('lock') + '<h2>' + esc(mod.nombre) + ' no está en tu plan</h2><p>' + esc(mod.desc) + '</p><p class="muted">Viene desde el plan <b>' + esc(plan.nombre) + '</b>. Puedes probarlo ahora sin perder nada.</p>' +
      '<div class="fila"><a class="btn btn-primary" href="app.html?plan=' + claveP + '&demo=' + SC.sesion.rol + '#/' + v + '">Probar con plan ' + esc(plan.nombre) + '</a>' +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/' + SC.planes.WHATSAPP + '?text=' + msg + '">Cotizar por WhatsApp</a></div></div>';
  }

  function render() {
    if (!SC.sesion) return;
    SC.ui.cerrarPanel();
    let { vista, params } = ruta();
    const R = ROLES[SC.sesion.rol];
    const bloqueada = (R.nav.includes(vista) || R.extra.includes(vista)) && !habilitada(vista);
    if (!puede(vista) && !bloqueada) { vista = habilitada(R.inicio) ? R.inicio : R.nav.find(habilitada); history.replaceState(null, '', location.pathname + location.search + '#/' + vista); params = new URLSearchParams(); }
    const def = SC.vistas[vista];
    document.getElementById('titulo').textContent = def.titulo;
    document.title = def.titulo + ' · SecurityLifeCam';
    const activa = def.padre || vista;
    document.querySelectorAll('#nav a, #tabbar a').forEach(a => { const on = a.dataset.v === activa; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    // nodo nuevo en cada render: así no se acumulan los eventos de la vista anterior
    const viejo = document.getElementById('vista');
    const el = viejo.cloneNode(false);
    viejo.replaceWith(el);
    el.className = 'vista v-' + vista;
    document.body.dataset.vista = vista;
    if (bloqueada) renderBloqueada(el, vista); else def.render(el, params);
    window.scrollTo(0, 0);
  }
  SC.refrescar = () => { pintarNav(); render(); };
  SC.refrescarNav = () => { pintarNav(); const { vista } = ruta(); const d = SC.vistas[vista]; const activa = (d && d.padre) || vista; document.querySelectorAll('#nav a, #tabbar a').forEach(a => a.classList.toggle('on', a.dataset.v === activa)); };

  function salirDemo() {
    sessionStorage.removeItem('slc-rol');
    SC.sesion = null;
    history.replaceState(null, '', location.pathname + '?login=1');
  }
  async function salir() {
    if (SC.sesion && SC.sesion.nube) {
      await SC.nube.salir();
      localStorage.removeItem('slc-modo');
      SC.sesion = null;
      SC.store.init();
      history.replaceState(null, '', location.pathname + '?login=1');
      mostrarLogin('entrar');
      SC.ui.toast('Cerraste sesión');
      return;
    }
    sessionStorage.removeItem('slc-rol');
    SC.sesion = null;
    history.replaceState(null, '', location.pathname);
    mostrarSelector();
  }

  /* ===== Cuenta real (Neon) ===== */
  function cajaSel(html) {
    document.body.classList.add('en-selector');
    const s = document.getElementById('selector');
    s.hidden = false;
    s.innerHTML = '<div class="sel-box"><a class="marca" href="index.html">' + logo() + '</a>' + html + '</div>';
    return s;
  }

  function mostrarLogin(tab) {
    const entrar = tab !== 'crear';
    const s = cajaSel(
      '<h1>' + (entrar ? 'Inicia sesión' : 'Crea tu cuenta') + '</h1>' +
      '<p class="sel-sub">' + (entrar ? 'Entra con tu correo para ver las cotizaciones de tu empresa en cualquier equipo.' : 'El dueño crea la empresa; los técnicos se unen con el código que les pasa el dueño.') + '</p>' +
      '<div class="seg tabs-login" role="tablist"><button type="button" role="tab" aria-selected="' + entrar + '" aria-pressed="' + entrar + '" data-tab="entrar">Iniciar sesión</button><button type="button" role="tab" aria-selected="' + !entrar + '" aria-pressed="' + !entrar + '" data-tab="crear">Crear cuenta</button></div>' +
      '<form class="form-login" novalidate>' +
      (entrar ? '' : '<label class="campo"><span>Tu nombre</span><input name="nombre" autocomplete="name" required placeholder="Ej.: Juan Pérez"></label>') +
      '<label class="campo"><span>Correo</span><input name="correo" type="email" inputmode="email" autocomplete="email" required placeholder="tucorreo@ejemplo.com"></label>' +
      '<label class="campo"><span>Contraseña</span><input name="clave" type="password" autocomplete="' + (entrar ? 'current-password' : 'new-password') + '" required minlength="8" placeholder="' + (entrar ? '' : 'Mínimo 8 caracteres') + '"></label>' +
      (entrar ? '' : pasoEmpresa()) +
      '<p class="err-login" role="alert" hidden></p>' +
      '<button class="btn btn-primary btn-lg" type="submit">' + (entrar ? 'Entrar' : 'Crear cuenta') + '</button></form>' +
      '<p class="sel-nota">' + icon('info') + '<span>¿Solo quieres mirar? <a href="app.html" data-demo>Usa el demo con datos ficticios</a>.</span></p>');
    s.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => mostrarLogin(b.dataset.tab));
    s.querySelector('[data-demo]').onclick = e => { e.preventDefault(); localStorage.removeItem('slc-modo'); history.replaceState(null, '', location.pathname); mostrarSelector(); };
    enlazarEmpresa(s);
    const f = s.querySelector('form');
    f.querySelector('input').focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const err = f.querySelector('.err-login');
      const falta = validar(d, entrar);
      if (falta) { err.textContent = falta; err.hidden = false; return; }
      const btn = f.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = entrar ? 'Entrando…' : 'Creando tu cuenta…'; err.hidden = true;
      try {
        if (entrar) await SC.nube.entrar(d.correo, d.clave);
        else {
          await SC.nube.registrar(d.nombre, d.correo, d.clave);
          await unirOCrear(d);
        }
        await arrancarNube();
      } catch (ex) {
        err.textContent = SC.nube.traducir(ex); err.hidden = false;
        btn.disabled = false; btn.textContent = entrar ? 'Entrar' : 'Crear cuenta';
      }
    };
  }

  function pasoEmpresa() {
    return '<fieldset class="emp-paso"><legend>¿Cómo vas a usar SecurityLifeCam?</legend>' +
      '<label class="check"><input type="radio" name="tipo" value="dueno" checked><span><b>Soy el dueño:</b> crear mi empresa</span></label>' +
      '<label class="check"><input type="radio" name="tipo" value="tecnico"><span><b>Soy técnico:</b> tengo un código</span></label>' +
      '<label class="campo" data-para="dueno"><span>Nombre de tu empresa</span><input name="empresa" placeholder="Ej.: LifeSystem Solution" value="LifeSystem Solution"></label>' +
      '<label class="campo" data-para="tecnico" hidden><span>Código que te dio el dueño</span><input name="codigo" autocapitalize="characters" placeholder="Ej.: 4F2A9C"></label></fieldset>';
  }
  function enlazarEmpresa(s) {
    s.querySelectorAll('input[name=tipo]').forEach(r => r.onchange = () => {
      s.querySelectorAll('[data-para]').forEach(x => { x.hidden = x.dataset.para !== r.value; });
    });
  }
  function validar(d, entrar) {
    if (!entrar && !String(d.nombre || '').trim()) return 'Escribe tu nombre.';
    if (d.correo !== undefined && !/^\S+@\S+\.\S+$/.test(String(d.correo).trim())) return 'Escribe un correo válido, por ejemplo nombre@gmail.com.';
    if (d.clave !== undefined && String(d.clave).length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
    if (d.tipo === 'tecnico' && !String(d.codigo || '').trim()) return 'Escribe el código que te dio el dueño de la empresa.';
    if (d.tipo === 'dueno' && !String(d.empresa || '').trim()) return 'Escribe el nombre de tu empresa.';
    return '';
  }
  async function unirOCrear(d) {
    const nombre = String(d.nombre || (SC.nube.usuario && SC.nube.usuario.name) || '').trim();
    if (d.tipo === 'tecnico') await SC.nube.unirse(d.codigo, nombre);
    else await SC.nube.crearEmpresa(d.empresa, nombre);
  }

  /* Cuenta creada pero sin empresa (por ejemplo, se cortó internet a mitad del registro) */
  function mostrarEmpresa(usuario) {
    const s = cajaSel('<h1>Un paso más</h1><p class="sel-sub">Tu cuenta (' + esc(usuario.email) + ') todavía no está en ninguna empresa.</p>' +
      '<form class="form-login" novalidate><label class="campo"><span>Tu nombre</span><input name="nombre" value="' + esc(usuario.name || '') + '" required></label>' + pasoEmpresa() +
      '<p class="err-login" role="alert" hidden></p><button class="btn btn-primary btn-lg" type="submit">Continuar</button></form>' +
      '<p class="sel-nota"><button type="button" class="btn btn-ghost btn-sm" data-salir>Cerrar sesión</button></p>');
    enlazarEmpresa(s);
    s.querySelector('[data-salir]').onclick = async () => { await SC.nube.salir(); localStorage.removeItem('slc-modo'); mostrarLogin('entrar'); };
    const f = s.querySelector('form');
    f.onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const err = f.querySelector('.err-login');
      const falta = validar(d, false);
      if (falta) { err.textContent = falta; err.hidden = false; return; }
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      try { await unirOCrear(d); await arrancarNube(); }
      catch (ex) {
        // la cuenta ya tiene empresa: no hay nada que crear, solo entrar
        if (/ya pertenece a una empresa/i.test(SC.nube.traducir(ex))) { await arrancarNube(); return; }
        err.textContent = SC.nube.traducir(ex); err.hidden = false; btn.disabled = false; }
    };
  }

  async function arrancarNube() {
    cajaSel('<h1>Cargando tu empresa…</h1><p class="sel-sub">Un momento, estamos trayendo tus cotizaciones.</p>');
    let r;
    try { r = await SC.nube.cargar(); }
    catch (ex) {
      cajaSel('<h1>No pudimos conectarnos</h1><p class="sel-sub">' + esc(SC.nube.traducir(ex)) + '</p><button class="btn btn-primary btn-lg" type="button" data-re>Reintentar</button>');
      document.querySelector('[data-re]').onclick = arrancarNube;
      return;
    }
    if (r.estado === 'sin-sesion') { localStorage.removeItem('slc-modo'); mostrarLogin('entrar'); return; }
    if (r.estado === 'sin-empresa') { mostrarEmpresa(r.usuario); return; }
    localStorage.setItem('slc-modo', 'nube');
    SC.store.usarNube(r.db);
    history.replaceState(null, '', location.pathname + (location.hash || ''));
    iniciarSesion(r.miembro.rol, { id: r.usuario.id, nombre: r.miembro.nombre, cargo: r.miembro.cargo });
    document.getElementById('selector').hidden = true;
    document.body.classList.remove('en-selector');
    pintarNav();
    if (!location.hash) location.hash = '#/' + ROLES[r.miembro.rol].inicio; else render();
  }

  function logo() {
    return '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="var(--brand)"/><path d="M7 11h13l5 3.5v3L20 21H7z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="21" cy="16" r="1.6" fill="#fff"/><path d="M12 21v4M9 25h6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg><span class="logo-t">SecurityLife<b>Cam</b></span>';
  }
  SC.logo = logo;

  function mostrarSelector() {
    document.body.classList.add('en-selector');
    const s = document.getElementById('selector');
    s.hidden = false;
    const db = SC.store.db;
    const card = (rol, titulo, desc, ill) => '<button class="rol" data-rol="' + rol + '">' + SC.illus(ill, 52) + '<span><b>' + titulo + '</b><span>' + desc + '</span></span>' + icon('arrowR') + '</button>';
    s.innerHTML = '<div class="sel-box"><a class="marca" href="index.html">' + logo() + '</a>' +
      '<h1>¿Con qué rol quieres entrar?</h1><p class="sel-sub">Demo del cotizador de cámaras para <b>' + esc(db.empresa.nombre) + '</b>.</p>' +
      '<div class="roles">' +
      card('tecnico', 'Técnico', 'Kevin cotiza donde el cliente: elige el sistema, mide cada cámara y envía el precio. No ve costos ni ganancia.', 'mano') +
      card('dueno', 'Dueña', 'Rocío revisa lo cotizado y lo ganado, edita precios y reglas, y ve cuánto deja cada trabajo.', 'monitor') +
      '</div><p class="sel-nota">' + icon('info') + 'Datos ficticios. El envío por WhatsApp está simulado.</p>' +
      '<div class="sel-cuenta"><span>¿Ya usas SecurityLifeCam en tu negocio?</span><button type="button" class="btn btn-dark" data-login>' + icon('user') + 'Iniciar sesión</button></div></div>';
    s.querySelector('[data-login]').onclick = () => { history.replaceState(null, '', location.pathname + '?login=1'); mostrarLogin('entrar'); };
    s.querySelectorAll('[data-rol]').forEach(b => b.onclick = () => {
      history.replaceState(null, '', location.pathname + '?demo=' + b.dataset.rol);
      sessionStorage.setItem('slc-rol', b.dataset.rol);
      entrar(b.dataset.rol);
    });
  }

  function entrar(rol) {
    iniciarSesion(rol);
    document.getElementById('selector').hidden = true;
    document.body.classList.remove('en-selector');
    pintarNav();
    const R = ROLES[rol], ini = habilitada(R.inicio) ? R.inicio : R.nav.find(habilitada);
    if (!location.hash) location.hash = '#/' + ini; else render();
  }

  function atajos(e) {
    if (!SC.sesion || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { SC.ui.cerrarPanel(); return; }
    if (e.key === '/') { const s = document.querySelector('#vista [data-buscar]'); if (s) { e.preventDefault(); s.focus(); } }
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); SC.ir('cotizar', { nueva: 1 }); }
    if (e.key === '?') { e.preventDefault(); ayudaAtajos(); }
  }
  function ayudaAtajos() {
    SC.ui.modal('Atajos de teclado', '<dl class="atajos"><dt><kbd>N</kbd></dt><dd>Nueva cotización</dd><dt><kbd>/</kbd></dt><dd>Buscar en la pantalla</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar el detalle</dd><dt><kbd>?</kbd></dt><dd>Ver esta ayuda</dd></dl>', [['ok', 'Entendido', 'btn-dark']]);
  }

  function init() {
    tema();
    SC.store.init();
    document.getElementById('side-logo').innerHTML = logo();
    document.getElementById('btn-tema').onclick = () => tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    document.getElementById('btn-salir').onclick = salir;
    document.getElementById('btn-atajos').onclick = ayudaAtajos;
    document.getElementById('btn-sim').onclick = () => SC.ir('cotizar', { sim: 1 });
    window.addEventListener('hashchange', render);
    document.addEventListener('keydown', atajos);
    const qs = new URLSearchParams(location.search);
    if (qs.get('demo')) localStorage.removeItem('slc-modo');
    if (localStorage.getItem('slc-modo') === 'nube') { arrancarNube(); return; }
    if (qs.get('login')) { mostrarLogin(qs.get('login') === 'crear' ? 'crear' : 'entrar'); return; }
    const rol = rolInicial();
    if (rol && ROLES[rol]) entrar(rol); else mostrarSelector();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
