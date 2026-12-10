/* Utilidades de interfaz: formato, plurales, toasts, panel, modal, cinta métrica, gráficos */
(function () {
  const SC = (window.SC = window.SC || {});
  SC.vistas = SC.vistas || {};

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : (varios || uno + 's'));
  const pad = n => String(n).padStart(2, '0');
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

  function hora(t) { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fecha(t) { const d = new Date(t); return d.getDate() + ' ' + MESES[d.getMonth()]; }
  function fechaLarga(t) { const d = new Date(t); return d.getDate() + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'][d.getMonth()] + ' de ' + d.getFullYear(); }
  function esHoy(t) { return new Date(t).toDateString() === new Date().toDateString(); }
  function dias(t) { return Math.floor((Date.now() - t) / 864e5); }
  function cuando(t) {
    const m = Math.round((Date.now() - t) / 6e4);
    if (m < 1) return 'ahora';
    if (m < 60) return 'hace ' + m + ' min';
    if (esHoy(t)) return 'hoy ' + hora(t);
    const ay = new Date(); ay.setDate(ay.getDate() - 1);
    if (new Date(t).toDateString() === ay.toDateString()) return 'ayer ' + hora(t);
    return DIAS[new Date(t).getDay()] + ' ' + fecha(t);
  }
  // unidad en plural cuando hace falta: 1 tira / 32 tiras
  const UND_PL = { tira: 'tiras', juego: 'juegos', punto: 'puntos', par: 'pares', caja: 'cajas', kit: 'kits', servicio: 'servicios', equipo: 'equipos', bolsa: 'bolsas', 'cámara': 'cámaras', visita: 'visitas', rollo: 'rollos', tubo: 'tubos', celular: 'celulares' };
  const unidad = (und, cant) => Number(cant) === 1 || !UND_PL[und] ? und : UND_PL[und];
  const soles = (n, dec) => 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: dec === 0 ? 0 : 2, maximumFractionDigits: dec === 0 ? 0 : 2 });
  const num = n => Number(n).toLocaleString('es-PE', { maximumFractionDigits: 2 });
  const nombreCorto = n => { const p = String(n || '').split(' '); return p[0] + (p[1] ? ' ' + p[1] : ''); };
  const iniciales = n => String(n || '?').split(' ').slice(0, 2).map(x => x[0]).join('');
  function avatar(n) { return '<span class="avatar" aria-hidden="true">' + esc(iniciales(n)) + '</span>'; }

  const ESTADOS = {
    borrador: { txt: 'Borrador', cls: 'st-draft', ic: 'edit' },
    enviada: { txt: 'Enviada', cls: 'st-sent', ic: 'send' },
    aceptada: { txt: 'Aceptada', cls: 'st-ok', ic: 'check' },
    perdida: { txt: 'Perdida', cls: 'st-lost', ic: 'x' }
  };
  function estado(e) { const s = ESTADOS[e] || { txt: e, cls: '', ic: 'info' }; return '<span class="estado ' + s.cls + '">' + SC.icon(s.ic) + s.txt + '</span>'; }
  function sistemaTag(s) { const d = SC.motor.SISTEMAS[s]; return '<span class="sis sis-' + s + '">' + esc(d ? d.nombre : s) + '</span>'; }

  // marca vertical con su etiqueta; cerca de los bordes la etiqueta se alinea hacia adentro
  const lim = (pct, txt) => '<span class="c-lim' + (pct < 14 ? ' izq' : pct > 86 ? ' der' : '') + '" style="left:' + pct + '%"><i></i><b>' + esc(txt) + '</b></span>';

  /* Cinta métrica de un tramo.
     WiFi: 0..incluidos en gris ("lo trae la cámara"), lo que pasa en rojo ("se compra").
     DVR/NVR: el tramo en tinta y una marca del límite si entra en la escala. */
  function cinta(tr, opts) {
    opts = opts || {};
    const m = Math.max(0, tr.metros || 0);
    const ref = Math.max(m, tr.maxGrupo || 0);
    let escala, html = '';
    if (tr.tipo === 'wifi') {
      escala = Math.max(6, Math.ceil(ref + 1));
      const inc = Math.min(m, tr.incluidos);
      const comp = Math.max(0, m - tr.incluidos);
      html += '<span class="c-inc" style="width:' + (inc / escala * 100) + '%"></span>';
      if (comp > 0) html += '<span class="c-buy" style="left:' + (tr.incluidos / escala * 100) + '%;width:' + (comp / escala * 100) + '%"></span>';
      html += lim(tr.incluidos / escala * 100, num(tr.incluidos) + ' m incluidos');
    } else {
      escala = Math.max(30, Math.ceil(ref * 1.25 / 10) * 10);
      const pasa = m > tr.limite;
      if (escala > tr.limite * 1.1 || ref > tr.limite) escala = Math.max(escala, Math.ceil(tr.limite * 1.15));
      html += '<span class="' + (pasa ? 'c-buy' : 'c-run') + '" style="width:' + Math.min(100, m / escala * 100) + '%"></span>';
      if (tr.limite <= escala) html += lim(tr.limite / escala * 100, 'límite ' + tr.limite + ' m');
    }
    // marcas: cada metro en WiFi, cada 10 m o 50 m en cableado
    const paso = tr.tipo === 'wifi' ? 1 : escala > 120 ? 50 : 10;
    let marcas = '';
    for (let x = paso; x < escala; x += paso) marcas += '<i style="left:' + (x / escala * 100) + '%"' + (x % (paso * 5) === 0 || tr.tipo === 'wifi' ? ' class="g"' : '') + '></i>';
    const etiqueta = tr.tipo === 'wifi'
      ? (m <= tr.incluidos ? 'Llega con el cable de la cámara' : 'Se compra ' + num(m - tr.incluidos) + ' m de cable')
      : (m > tr.limite ? 'Pasa el límite por ' + num(m - tr.limite) + ' m' : num(m) + ' m de cable desde la base');
    return '<div class="cinta' + (opts.grande ? ' cinta-g' : '') + '" role="img" aria-label="' + esc(etiqueta) + '">' +
      '<div class="c-bar">' + html + '<span class="c-marcas">' + marcas + '</span></div>' +
      '<div class="c-pie"><span>0</span><em class="' + ((tr.tipo === 'wifi' ? m > tr.incluidos : m > tr.limite) ? 'buy' : '') + '">' + esc(etiqueta) + '</em><span>' + escala + ' m</span></div></div>';
  }

  /* Toasts */
  function toast(msg, tipo) {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'toast toast-' + (tipo || 'ok');
    el.innerHTML = SC.icon(tipo === 'error' ? 'alert' : tipo === 'info' ? 'info' : 'check') + '<span>' + esc(msg) + '</span>';
    box.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3800);
  }

  /* Panel lateral (en celular ocupa toda la pantalla) */
  let panelPrev = null;
  function panel(html, onClose) {
    cerrarPanel();
    panelPrev = document.activeElement;
    const w = document.createElement('div');
    w.className = 'panel-wrap';
    w.innerHTML = '<div class="panel-bg" data-close></div><aside class="panel" role="dialog" aria-modal="true" tabindex="-1">' + html + '</aside>';
    document.body.appendChild(w);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => w.classList.add('in'));
    w.addEventListener('click', e => { if (e.target.closest('[data-close]')) cerrarPanel(); });
    w._onClose = onClose;
    w.querySelector('.panel').focus();
    return w.querySelector('.panel');
  }
  function cerrarPanel() {
    const w = document.querySelector('.panel-wrap');
    if (!w) return;
    if (w._onClose) w._onClose();
    w.remove();
    document.body.classList.remove('no-scroll');
    if (panelPrev && panelPrev.focus && document.contains(panelPrev)) panelPrev.focus();
  }

  function modal(titulo, cuerpo, botones) {
    return new Promise(res => {
      const d = document.createElement('dialog');
      d.className = 'modal';
      d.innerHTML = '<form method="dialog"><h3>' + esc(titulo) + '</h3><div class="modal-body">' + cuerpo + '</div><div class="modal-acc">' +
        (botones || [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Aceptar', 'btn-primary']]).map(b => '<button class="btn ' + b[2] + '" value="' + b[0] + '">' + b[1] + '</button>').join('') + '</div></form>';
      document.body.appendChild(d);
      const form = d.querySelector('form');
      let hecho = false;
      const fin = v => { if (hecho) return; hecho = true; const data = new FormData(form); if (d.open) d.close(v); d.remove(); res({ v, data }); };
      // el botón responde en el mismo toque (no espera el evento «close», que algunos navegadores atrasan)
      d.querySelectorAll('.modal-acc button').forEach(b => b.addEventListener('click', e => {
        e.preventDefault();
        if (b.disabled) return;
        if (b.value === 'ok' && !form.reportValidity()) return;
        fin(b.value);
      }));
      d.addEventListener('close', () => fin(d.returnValue)); // Esc o cerrar de otra forma
      d.showModal();
    });
  }

  function vacio(ic, titulo, texto, accion) {
    return '<div class="vacio">' + SC.icon(ic) + '<h3>' + esc(titulo) + '</h3>' + (texto ? '<p>' + esc(texto) + '</p>' : '') + (accion || '') + '</div>';
  }

  /* Gráfico de barras accesible */
  function barras(datos, opts) {
    opts = opts || {};
    const max = Math.max(1, ...datos.map(d => d.v));
    const h = opts.alto || 160;
    return '<div class="barras' + (opts.horizontal ? ' horiz' : '') + '" style="--h:' + h + 'px">' + datos.map(d =>
      '<div class="b" title="' + esc(d.l + ': ' + (d.fmt || d.v)) + '"><span class="bv num">' + esc(d.fmt || d.v) + '</span><span class="bb' + (d.cls ? ' ' + d.cls : '') + '" style="--v:' + (d.v / max * 100).toFixed(1) + '"></span><span class="bl">' + esc(d.l) + '</span></div>').join('') + '</div>';
  }

  /* Descarga CSV para Excel (BOM + separador ;) */
  function csv(nombre, filas) {
    const txt = '﻿' + filas.map(f => f.map(v => { const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* Imagen del usuario (logo o foto) → data URL más chica, para guardarla en la base sin ocupar mucho */
  function reducirImagen(file, maxW, maxH, tipo, calidad) {
    return new Promise((ok, mal) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, maxW / img.width, maxH / img.height);
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
        const g = cv.getContext('2d');
        if (tipo === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
        g.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        ok(cv.toDataURL(tipo || 'image/jpeg', calidad || 0.7));
      };
      img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('imagen')); };
      img.src = url;
    });
  }
  // fecha para inputs type=date (hora local) y de vuelta
  const fechaInput = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const deFechaInput = (s, hora) => { const [y, m, d] = String(s).split('-').map(Number); const [hh, mm] = String(hora || '09:00').split(':').map(Number); return new Date(y, m - 1, d, hh || 0, mm || 0).getTime(); };

  SC.ui = { reducirImagen, fechaInput, deFechaInput, esc, plural, unidad, hora, fecha, fechaLarga, cuando, dias, soles, num, esHoy, nombreCorto, iniciales, avatar, estado, sistemaTag, cinta, toast, panel, cerrarPanel, modal, vacio, barras, csv, ESTADOS };
})();
