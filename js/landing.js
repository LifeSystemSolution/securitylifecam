/* Landing: widget con el mismo motor del sistema, calculadora de estimación y enlaces de WhatsApp */
(function () {
  const SC = window.SC;
  const { esc, soles, num } = SC.ui;
  const WSP = '51957111471';
  const db = SC.seed(); // datos en memoria: catálogo y reglas de la demo

  function tema(t) {
    if (t) localStorage.setItem('slc-tema', t);
    const v = localStorage.getItem('slc-tema') || 'light';
    document.documentElement.dataset.theme = v;
    const b = document.getElementById('btn-tema');
    b.innerHTML = SC.icon(v === 'dark' ? 'sun' : 'moon');
    b.setAttribute('aria-label', v === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro');
  }

  const logo = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="var(--brand)"/><path d="M7 11h13l5 3.5v3L20 21H7z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="21" cy="16" r="1.6" fill="#fff"/><path d="M12 21v4M9 25h6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg><span class="logo-t">SecurityLife<b>Cam</b></span>';

  /* ===== Widget ===== */
  const cot = {
    sistema: 'dvr', diasGrabacion: 15, descuentoPct: 0,
    camaras: [
      { nombre: 'Puerta', lugar: 'exterior', metros: 14, senal: 'buena' },
      { nombre: 'Caja', lugar: 'interior', metros: 9, senal: 'buena' },
      { nombre: 'Almacén', lugar: 'interior', metros: 22, senal: 'buena' }
    ]
  };
  const WIFI_M = [1.5, 3, 5];
  const CABLE_M = [14, 9, 22];
  const setModelos = () => cot.camaras.forEach(c => { c.modelo = SC.motor.modeloPorDefecto(cot.sistema, c.lugar, db.ajustes.reglas); });
  setModelos();

  function tramo(c) {
    const R = db.ajustes.reglas;
    const max = Math.max(...cot.camaras.map(k => k.metros));
    // escala fija (8 m o 120 m) para que el deslizador coincida con la cinta
    return cot.sistema === 'wifi' ? { tipo: 'wifi', metros: c.metros, incluidos: R.wifi.metrosIncluidos, maxGrupo: 7 } :
      { tipo: cot.sistema, metros: c.metros, limite: cot.sistema === 'nvr' ? R.cableado.limiteNVR : R.cableado.limiteDVR, maxGrupo: 96 };
  }

  function pintarCams() {
    const wifi = cot.sistema === 'wifi';
    const max = wifi ? 8 : 120;
    document.getElementById('w-cams').innerHTML = cot.camaras.map((c, i) =>
      '<li><div class="wc-h"><b>' + esc(c.nombre) + '</b><span class="num"><output id="wo-' + i + '">' + num(c.metros) + '</output> m ' + (wifi ? 'al tomacorriente' : 'desde la base') + '</span></div>' +
      '<div class="wc-cinta"><div class="wc-c">' + SC.ui.cinta(tramo(c)) + '</div>' +
      '<input type="range" min="0" max="' + max + '" step="' + (wifi ? 0.5 : 1) + '" value="' + c.metros + '" data-i="' + i + '" aria-label="Metros de ' + esc(c.nombre) + '"></div></li>').join('');
  }
  function pintarCintas() {
    document.querySelectorAll('#w-cams li').forEach((li, i) => { li.querySelector('.wc-c').innerHTML = SC.ui.cinta(tramo(cot.camaras[i])); li.querySelector('output').textContent = num(cot.camaras[i].metros); });
  }
  function pintarRes() {
    const r = SC.motor.calcular(cot, db);
    const top = r.lineas.filter(l => l.grupo !== 'mano').slice(0, 4);
    const malo = r.avisos.find(a => a.nivel === 'bad');
    document.getElementById('w-res').innerHTML =
      '<div class="wr-tot"><span>Total con IGV</span><b class="num">' + soles(r.t.total) + '</b></div>' +
      (malo ? '<p class="wr-av">' + SC.icon('alert') + esc(malo.texto) + '</p>' : '') +
      '<ul class="wr-l">' + top.map(l => '<li><span class="num">' + num(l.cant) + ' ' + esc(l.und) + '</span><span>' + esc(l.desc) + '</span><em>' + esc(l.porque[0]) + '</em></li>').join('') + '</ul>' +
      '<a class="wr-mas" href="app.html?demo=tecnico#/cotizar?sim=1">Ver las ' + r.lineas.length + ' líneas en la demo ' + SC.icon('arrowR') + '</a>';
  }

  function widget() {
    const w = document.getElementById('widget');
    pintarCams(); pintarRes();
    w.addEventListener('input', e => {
      const t = e.target;
      if (t.type !== 'range') return;
      cot.camaras[Number(t.dataset.i)].metros = Number(t.value);
      pintarCintas(); pintarRes();
    });
    w.addEventListener('click', e => {
      const b = e.target.closest('[data-wsis]');
      if (!b || b.dataset.wsis === cot.sistema) return;
      const antes = cot.sistema;
      cot.sistema = b.dataset.wsis;
      if (cot.sistema === 'wifi') cot.camaras.forEach((c, i) => { c.metros = WIFI_M[i]; });
      else if (antes === 'wifi') cot.camaras.forEach((c, i) => { c.metros = CABLE_M[i]; });
      setModelos();
      w.querySelectorAll('[data-wsis]').forEach(x => x.setAttribute('aria-pressed', x === b));
      pintarCams(); pintarRes();
    });
  }

  /* ===== Calculadora (estimación) ===== */
  function calculadora() {
    const v = id => Math.max(0, Number(document.getElementById(id).value) || 0);
    const pintar = () => {
      const perdido = v('k-acep') * v('k-olv');
      const minAhorro = Math.max(0, v('k-min') - 10) * v('k-cot');
      document.getElementById('k-out').innerHTML =
        '<div><b class="num">' + soles(perdido, 0) + '</b><span>al mes en piezas que hoy pones de tu bolsillo</span></div>' +
        '<div><b class="num">' + num(Math.round(minAhorro / 60 * 10) / 10) + ' h</b><span>al mes que dejas de pasar armando cotizaciones</span></div>' +
        '<p>Estimación, no promesa. Supone que con el cotizador cada cotización toma unos 10 minutos y que ya no se olvida ninguna pieza del catálogo.</p>';
    };
    ['k-acep', 'k-olv', 'k-min', 'k-cot'].forEach(id => document.getElementById(id).addEventListener('input', pintar));
    pintar();
  }

  function init() {
    tema();
    document.getElementById('btn-tema').onclick = () => tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    document.getElementById('l-logo').innerHTML = logo;
    document.getElementById('pie-logo').innerHTML = logo;
    [['ill-wifi', 'wifi', 36], ['ill-dvr', 'dvr', 36], ['ill-nvr', 'nvr', 36]].forEach(x => { const el = document.getElementById(x[0]); if (el) el.outerHTML = SC.illus(x[1], x[2]); });
    const msg = encodeURIComponent('Hola, vi la demo de SecurityLifeCam y quiero el cotizador de cámaras para mi negocio.');
    document.querySelectorAll('[data-wsp]').forEach(a => { a.href = 'https://wa.me/' + WSP + '?text=' + msg; a.target = '_blank'; a.rel = 'noopener'; });
    widget();
    calculadora();
    planes();
  }

  /* ===== Planes, "arma tu plan" y probar por rol ===== */
  function planes() {
    const P = SC.planes, icon = SC.icon, orden = ['basico', 'control', 'completo'];
    const wa = t => 'https://wa.me/' + WSP + '?text=' + encodeURIComponent(t);
    document.getElementById('planes-lista').innerHTML = orden.map((k, i) => {
      const p = P.PLANES[k];
      const nuevos = i === 0 ? p.mods : p.mods.filter(m => !P.PLANES[orden[i - 1]].mods.includes(m));
      return '<article class="l-plan' + (k === 'control' ? ' l-plan-dest' : '') + '"><h3>' + esc(p.nombre) + '</h3><p class="l-plan-para">' + esc(p.para) + '</p>' +
        '<ul>' + (i ? '<li class="mas">' + icon('check') + 'Todo lo del plan ' + esc(P.PLANES[orden[i - 1]].nombre) + '</li>' : '') + nuevos.map(m => '<li>' + icon('check') + '<span><b>' + esc(P.MODULOS[m].nombre) + '</b><small>' + esc(P.MODULOS[m].desc) + '</small></span></li>').join('') + '</ul>' +
        '<div class="l-plan-acc"><a class="btn ' + (k === 'control' ? 'btn-primary' : 'btn-dark') + '" href="app.html?plan=' + k + '">Probar ' + esc(p.nombre) + '</a><a class="btn btn-ghost" target="_blank" rel="noopener" href="' + wa('Hola, quiero cotizar SecurityLifeCam plan ' + p.nombre + ' para mi negocio de cámaras.') + '">Cotizar</a></div></article>';
    }).join('');
    const arma = document.getElementById('arma');
    const nFijos = Object.keys(P.MODULOS).filter(m => P.MODULOS[m].fijo).length;
    arma.innerHTML = '<div class="l-arma-h"><h3>Arma tu plan</h3><p class="muted">Marca solo los módulos que necesitas. Los ' + nFijos + ' primeros vienen siempre.</p></div><div class="l-am-lista">' +
      Object.keys(P.MODULOS).map(m => '<label class="l-am' + (P.MODULOS[m].fijo ? ' fijo' : '') + '"><input type="checkbox" value="' + m + '"' + (P.PLANES.basico.mods.includes(m) ? ' checked' : '') + (P.MODULOS[m].fijo ? ' disabled' : '') + '><span><b>' + esc(P.MODULOS[m].nombre) + '</b><small>' + esc(P.MODULOS[m].desc) + '</small></span></label>').join('') +
      '</div><div class="l-arma-f"><span data-n class="num"></span><a class="btn btn-primary" data-probar>Probar mi plan</a><a class="btn btn-line" data-wa target="_blank" rel="noopener">' + icon('whatsapp') + 'Cotizar este plan</a></div>';
    function armaAct() {
      const mods = [...arma.querySelectorAll('input:checked')].map(x => x.value);
      arma.querySelector('[data-n]').textContent = SC.ui.plural(mods.length, 'módulo elegido', 'módulos elegidos');
      arma.querySelector('[data-probar]').href = 'app.html?plan=custom&mods=' + mods.join(',');
      arma.querySelector('[data-wa]').href = wa('Hola, quiero cotizar SecurityLifeCam con estos módulos: ' + mods.map(m => P.MODULOS[m].nombre).join(', ') + '.');
    }
    arma.querySelectorAll('input').forEach(x => x.onchange = armaAct);
    armaAct();

    const ROLES_L = [
      ['tecnico', 'Técnico', 'Abre una visita de ejemplo con 4 cámaras y cotiza. No ve costos ni ganancia.', 'mano', () => 'cotizar?sim=1'],
      ['dueno', 'Dueña', 'Ve lo cotizado y lo ganado, edita precios y reglas.', 'monitor', k => (P.PLANES[k].mods.includes('inicio') ? 'inicio' : 'cotizaciones')]
    ];
    let planSel = 'completo';
    const selEl = document.getElementById('plan-sel'), rolesEl = document.getElementById('roles');
    selEl.innerHTML = orden.map(k => '<button type="button" data-p="' + k + '">Plan ' + P.PLANES[k].nombre + '</button>').join('');
    function pintarRoles() {
      selEl.querySelectorAll('[data-p]').forEach(b => { b.classList.toggle('on', b.dataset.p === planSel); b.setAttribute('aria-pressed', b.dataset.p === planSel); });
      rolesEl.innerHTML = ROLES_L.map(r => '<a class="demo-r" href="app.html?plan=' + planSel + '&demo=' + r[0] + '#/' + r[4](planSel) + '">' + SC.illus(r[3], 52) + '<span><b>' + r[1] + '</b><span>' + r[2] + '</span></span></a>').join('');
    }
    selEl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { planSel = b.dataset.p; pintarRoles(); });
    pintarRoles();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
