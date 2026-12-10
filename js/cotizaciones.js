/* Historial de cotizaciones y documento para el cliente (imprimible + WhatsApp simulado) */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, soles, num, plural } = SC.ui;
  const icon = SC.icon;
  const M = SC.motor;

  let filtro = { estado: 'todas', q: '' };

  function lista(el) {
    const db = SC.store.db;
    const cuenta = e => db.cotizaciones.filter(c => e === 'todas' || c.estado === e).length;
    const chips = [['todas', 'Todas'], ['enviada', 'Enviadas'], ['aceptada', 'Aceptadas'], ['perdida', 'Perdidas'], ['borrador', 'Borradores']]
      .map(c => '<button type="button" class="chip' + (filtro.estado === c[0] ? ' on' : '') + '" data-est="' + c[0] + '" aria-pressed="' + (filtro.estado === c[0]) + '">' + c[1] + ' <span class="num">' + cuenta(c[0]) + '</span></button>').join('');
    el.innerHTML = '<div class="fila entre lista-h"><label class="buscar">' + icon('search') + '<input type="search" data-buscar placeholder="Buscar cliente, distrito o número" value="' + esc(filtro.q) + '" aria-label="Buscar cotizaciones"><kbd>/</kbd></label>' +
      '<a class="btn btn-primary" href="#/cotizar?nueva=1">' + icon('plus') + 'Nueva cotización</a></div>' +
      '<div class="chips" role="group" aria-label="Filtrar por estado">' + chips + '</div><div id="lista"></div>';
    const pintarLista = () => {
      const q = filtro.q.trim().toLowerCase();
      const ls = db.cotizaciones.filter(c => (filtro.estado === 'todas' || c.estado === filtro.estado) &&
        (!q || (c.num + ' ' + c.cliente.nombre + ' ' + (c.cliente.contacto || '') + ' ' + c.cliente.distrito).toLowerCase().includes(q)));
      el.querySelector('#lista').innerHTML = ls.length ? '<ul class="cots">' + ls.map(fila).join('') + '</ul>' :
        SC.ui.vacio('file', q ? 'No hay cotizaciones con "' + filtro.q + '"' : 'No hay cotizaciones en este estado', q ? 'Prueba con otro nombre o distrito.' : '', '<a class="btn btn-line" href="#/cotizar?nueva=1">' + icon('plus') + 'Nueva cotización</a>');
    };
    pintarLista();
    el.addEventListener('click', e => { const b = e.target.closest('[data-est]'); if (b) { filtro.estado = b.dataset.est; lista(el.parentNode ? reemplazar(el) : el); } });
    el.querySelector('[data-buscar]').addEventListener('input', e => { filtro.q = e.target.value; pintarLista(); });
  }
  function reemplazar(el) { const n = el.cloneNode(false); el.replaceWith(n); return n; }

  function fila(c) {
    const n = c.camaras.length;
    const esperando = c.estado === 'enviada' && SC.ui.dias(c.creado) >= 3;
    return '<li><a class="cot-f" href="#/doc?id=' + c.id + '">' +
      '<span class="cf-sis">' + SC.illus(M.SISTEMAS[c.sistema].ill, 36) + '</span>' +
      '<span class="cf-t"><b>' + esc(c.cliente.nombre) + '</b><span>' + esc(c.num) + ' · ' + plural(n, 'cámara') + ' ' + M.SISTEMAS[c.sistema].nombre + ' · ' + esc(c.cliente.distrito || 'Sin distrito') + '</span></span>' +
      '<span class="cf-e">' + SC.ui.estado(c.estado) + (esperando ? '<small class="seguir">' + icon('clock') + 'Sin respuesta hace ' + plural(SC.ui.dias(c.creado), 'día') + '</small>' : '<small>' + SC.ui.cuando(c.creado) + '</small>') + '</span>' +
      '<span class="cf-m num">' + soles(c.total) + '</span></a></li>';
  }

  /* ===== Documento ===== */
  function doc(el, params) {
    const db = SC.store.db;
    const id = params.get('id');
    const c = id === 'primero' ? db.cotizaciones.find(x => x.estado !== 'borrador') : SC.store.cot(id);
    if (!c) { el.innerHTML = SC.ui.vacio('file', 'No encontramos esa cotización', 'Puede que se haya reiniciado la demo.', '<a class="btn btn-line" href="#/cotizaciones">Ver cotizaciones</a>'); return; }
    const res = M.calcular(c, db), t = res.t;
    const emp = db.empresa, aj = db.ajustes;
    const vence = c.creado + aj.validezDias * 864e5;
    const tec = SC.store.usuario(c.tecnico);
    const grupos = [['equipos', 'Equipos'], ['materiales', 'Materiales'], ['mano', 'Mano de obra'], ['extras', 'Extras']];
    const filas = grupos.map(g => {
      const ls = res.lineas.filter(l => l.grupo === g[0]);
      if (!ls.length) return '';
      return '<tr class="g"><th colspan="4">' + g[1] + '</th></tr>' + ls.map(l => '<tr><td class="num">' + num(l.cant) + ' ' + esc(SC.ui.unidad(l.und, l.cant)) + '</td><td>' + esc(l.desc) + (refCliente(l.ref) ? '<small class="ref">Modelo ' + esc(refCliente(l.ref)) + '</small>' : '') + '</td><td class="num r">' + conAntes(l.precioLista, l.precio) + '</td><td class="num r">' + conAntes(l.subtotalLista, l.subtotal) + '</td></tr>').join('') +
        // cada línea de mano de obra ya muestra su precio descontado; aquí solo el resumen del ahorro
        (g[0] === 'mano' && t.descuento ? '<tr class="h-desc"><td class="num">−' + num(t.descPct) + ' %</td><td>Descuento en mano de obra · usted ahorra ' + soles(t.descuento) + '</td><td></td><td class="num r">' + soles(t.manoNeta) + '</td></tr>' : '');
    }).join('');
    const T = aj.terminos;
    const term = (T[c.sistema] || []).concat(T.generales || []);
    const bloque = (titulo, xs) => xs && xs.length ? '<div class="h-tb"><h4>' + titulo + '</h4><ul>' + xs.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
    const dueno = SC.sesion.dueno;
    const cerrable = c.estado === 'enviada' || c.estado === 'borrador';

    el.innerHTML =
      '<div class="doc-acc no-print">' +
      '<a class="btn btn-ghost btn-sm" href="#/cotizaciones">' + icon('arrowL') + 'Cotizaciones</a>' +
      '<span class="doc-est">' + SC.ui.estado(c.estado) + (c.motivo ? '<small>' + esc(c.motivo) + '</small>' : '') + '</span>' +
      '<div class="doc-btns">' +
      '<button type="button" class="btn btn-primary" data-act="wsp">' + icon('whatsapp') + (c.estado === 'borrador' ? 'Enviar por WhatsApp' : 'Reenviar') + '</button>' +
      '<button type="button" class="btn btn-line" data-act="pdf">' + icon('file') + '<span>Descargar PDF</span></button>' +
      '<button type="button" class="btn btn-line hide-m" data-act="imprimir">' + icon('print') + '<span>Imprimir</span></button>' +
      '<a class="btn btn-line" href="#/cotizar?id=' + c.id + '">' + icon('edit') + '<span>Editar</span></a>' +
      (cerrable ? '<button type="button" class="btn btn-ok" data-act="aceptar">' + icon('check') + '<span>Aceptada</span></button><button type="button" class="btn btn-ghost" data-act="perder">' + icon('x') + '<span>Perdida</span></button>' : '<button type="button" class="btn btn-ghost" data-act="reabrir">Volver a pendiente</button>') +
      '<button type="button" class="btn btn-ghost" data-act="duplicar">' + icon('copy') + '<span>Duplicar</span></button>' +
      '</div></div>' +
      (dueno ? '<div class="interno no-print">' + icon('lock') + '<div><b>Solo tú ves esto</b><span>Costo ' + soles(t.costo) + ' · Ganancia ' + soles(t.ganancia) + (t.total ? ' (' + Math.round(t.ganancia / t.total * 100) + ' %)' : '') + ' · Cotizó ' + esc(tec ? SC.ui.nombreCorto(tec.nombre) : '') + '</span></div></div>' : '') +
      '<div data-cot="' + esc(c.id) + '">' + SC.operacion.panelDoc(c) + '</div>' +

      '<article class="hoja" id="hoja">' +
      '<header class="h-cab">' + cabEmpresa(emp) +
      '<div class="h-num"><b class="num">Cotización ' + esc(c.num) + '</b><span>' + SC.ui.fechaLarga(c.creado) + '</span><span>Válida hasta el ' + SC.ui.fechaLarga(vence) + '</span></div></header>' +
      '<section class="h-cli"><div><span>Cliente</span><b>' + esc(c.cliente.nombre) + '</b>' + (c.cliente.contacto ? '<span>Atención: ' + esc(c.cliente.contacto) + '</span>' : '') + '</div>' +
      '<div><span>Lugar de instalación</span><b>' + esc([c.cliente.direccion, c.cliente.distrito].filter(Boolean).join(', ') || 'Por confirmar') + '</b>' + (c.cliente.telefono ? '<span>Celular ' + esc(c.cliente.telefono) + '</span>' : '') + '</div></section>' +

      '<section class="h-sis">' + SC.illus(M.SISTEMAS[c.sistema].ill, 44) + '<div><b>Sistema ' + M.SISTEMAS[c.sistema].nombre + ' · ' + plural(c.camaras.length, 'cámara') + (c.audio || c.sistema === 'wifi' ? ' con audio' : '') + (c.sistema !== 'wifi' ? ' · ' + M.textoDias(c.diasGrabacion) + ' de grabación (disco ' + ((M.planGrabacion(c, db, c.diasGrabacion).disco || {}).tb || '?') + ' TB)' : '') + '</b><span>' + esc(term[0] || '') + '</span></div></section>' +

      '<section class="h-puntos"><h3>Puntos de cámara</h3><ol>' + c.camaras.map((k, i) => '<li><b>' + esc(k.nombre || 'Cámara ' + (i + 1)) + '</b><span>' + (k.lugar === 'exterior' ? 'Exterior' : 'Interior') + ' · ' + num(k.metros) + ' m ' + (c.sistema === 'wifi' ? 'al tomacorriente' : 'desde la base') + (k.altura ? ' · en altura' : '') + '</span></li>').join('') + '</ol></section>' +

      '<table class="h-tabla"><thead><tr><th>Cant.</th><th>Descripción</th><th class="r">P. unit.</th><th class="r">Importe</th></tr></thead><tbody>' + filas + '</tbody></table>' +
      '<div class="h-tot"><dl>' +
      (t.descuento ? '<dt>Subtotal sin descuento</dt><dd class="num">' + soles(t.subtotal) + '</dd><dt>Descuento ' + num(t.descPct) + ' % en mano de obra</dt><dd class="num desc">− ' + soles(t.descuento) + '</dd>' : '') +
      '<dt>Valor de venta</dt><dd class="num">' + soles(t.valorVenta) + '</dd><dt>IGV 18 %</dt><dd class="num">' + soles(t.igv) + '</dd>' +
      '<dt class="tt">Total</dt><dd class="tt num">' + soles(t.total) + '</dd></dl></div>' +
      (c.notas ? '<section class="h-notas"><h3>Notas</h3><p>' + esc(c.notas) + '</p></section>' : '') +
      '<section class="h-term"><h3>Términos y condiciones</h3>' + bloque('Sobre el sistema ' + M.SISTEMAS[c.sistema].nombre, T[c.sistema]) + bloque('Garantía', T.garantia) + bloque('Mantenimiento', T.mantenimiento) + bloque('Condiciones', T.generales) + '</section>' +
      '<footer class="h-firma"><div><span>' + esc(tec ? tec.nombre : '') + '</span><small>' + esc(tec ? tec.cargo : '') + ' · ' + esc(emp.nombre) + '</small></div><div><span>Acepto la cotización</span><small>Nombre, DNI y firma del cliente</small></div></footer>' +
      '</article>';

    SC.operacion.enlazar(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      if (a === 'imprimir') window.print();
      if (a === 'pdf') descargarPDF(c, b);
      if (a === 'wsp') whatsapp(c, t);
      if (a === 'aceptar') { cambiar(c, 'aceptada'); }
      if (a === 'perder') perder(c);
      if (a === 'reabrir') { c.estado = 'enviada'; delete c.cerrado; delete c.motivo; SC.store.log('Volvió a pendiente', c.num); SC.store.save(); SC.refrescar(); }
      if (a === 'duplicar') {
        SC.store.db.borrador = JSON.parse(JSON.stringify({ sistema: c.sistema, resolucion: c.resolucion, memoria: c.memoria, cliente: c.cliente, camaras: c.camaras, diasGrabacion: c.diasGrabacion, canales: c.canales || 0, audio: !!c.audio, canalizacion: c.canalizacion || '', extras: c.extras || [], descuentoPct: c.descuentoPct, notas: c.notas }));
        SC.store.save(); SC.ui.toast('Copia lista para editar'); SC.ir('cotizar');
      }
    });
  }

  function cambiar(c, estado, motivo) {
    c.estado = estado; c.cerrado = Date.now(); if (motivo) c.motivo = motivo;
    SC.store.log(estado === 'aceptada' ? 'Marcó como aceptada' : 'Marcó como perdida', c.num + ' · ' + soles(c.total) + (motivo ? ' · ' + motivo : ''));
    SC.store.save();
    SC.ui.toast(c.num + (estado === 'aceptada' ? ' aceptada. ¡A instalar!' : ' marcada como perdida'));
    SC.refrescar();
  }
  function perder(c) {
    const ops = ['Precio alto', 'Eligió otro proveedor', 'Lo dejará para después', 'No respondió'];
    SC.ui.modal('¿Por qué se perdió?', '<p class="muted">Así sabrás qué mejorar en los reportes.</p><div class="radios">' + ops.map((o, i) => '<label class="check"><input type="radio" name="m" value="' + o + '"' + (i === 0 ? ' checked' : '') + '><span>' + o + '</span></label>').join('') + '</div>',
      [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Marcar como perdida', 'btn-dark']]).then(r => { if (r.v === 'ok') cambiar(c, 'perdida', r.data.get('m')); });
  }

  function mensaje(c, t) {
    const emp = SC.store.db.empresa;
    return 'Hola' + (c.cliente.contacto ? ' ' + c.cliente.contacto.split(' ')[0] : '') + ', le saluda ' + emp.nombre.replace(' (ficticia)', '') + '.\n' +
      'Le envío la cotización ' + c.num + ' para su sistema ' + M.SISTEMAS[c.sistema].nombre + ' de ' + plural(c.camaras.length, 'cámara') + ':\n' +
      '• Total: ' + soles(t.total) + ' (incluye IGV)\n' +
      '• Incluye equipos, materiales, instalación y configuración en su celular.\n' +
      (c.sistema === 'wifi' ? '• Importante: la grabación queda en la memoria de cada cámara.\n' : '• La grabación queda guardada en una sola base con disco duro.\n') +
      'Válida por ' + SC.store.db.ajustes.validezDias + ' días. ¿Le parece si coordinamos la instalación?';
  }
  // precio con descuento: el de antes tachado y el nuevo debajo
  const conAntes = (antes, ahora) => antes != null && antes !== ahora ? '<s class="antes">' + soles(antes) + '</s>' + soles(ahora) : soles(ahora);

  /* El cliente solo ve el código del modelo: lo que esté entre paréntesis (notas de compra, precios) es interno */
  const refCliente = r => String(r || '').replace(/\s*\([^)]*\)/g, '').replace(/S\/\s*[\d.,]+/g, '').trim();

  /* Cabecera con el logo y los datos de la empresa (Ajustes → Tu empresa) */
  function cabEmpresa(emp) {
    const linea = [emp.direccion, emp.telefono, emp.correo].filter(Boolean).join(' · ');
    return '<div class="h-emp">' + (emp.logo ? '<img class="h-logo" src="' + esc(emp.logo) + '" alt="Logo de ' + esc(emp.nombre) + '">' : SC.logo()) +
      '<div><b>' + esc(emp.nombre) + '</b>' + (emp.ruc ? '<span>RUC ' + esc(emp.ruc) + '</span>' : '') + (linea ? '<span>' + esc(linea) + '</span>' : '') + '</div></div>';
  }

  /* ===== PDF de la cotización (html2pdf se carga solo cuando se necesita) ===== */
  const PDF_LIB = 'https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.2/dist/html2pdf.bundle.min.js';
  let cargaLib = null;
  function libPDF() {
    if (window.html2pdf) return Promise.resolve(window.html2pdf);
    return cargaLib || (cargaLib = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = PDF_LIB;
      s.onload = () => ok(window.html2pdf);
      s.onerror = () => { cargaLib = null; s.remove(); mal(new Error('No se pudo cargar el generador de PDF. Revisa tu internet.')); };
      document.head.appendChild(s);
    }));
  }
  const nombrePDF = c => 'Cotizacion ' + c.num + ' - ' + String(c.cliente.nombre || 'cliente').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 40) + '.pdf';
  async function hacerPDF(c) {
    const hoja = document.getElementById('hoja');
    if (!hoja) throw new Error('Abre la cotización para crear el PDF.');
    return pdfDe(hoja, nombrePDF(c));
  }
  /* Cualquier hoja (.hoja) que esté en la página → archivo PDF A4. También la usa la constancia de instalación. */
  async function pdfDe(hoja, nombre) {
    const h2p = await libPDF();
    // copia fuera de pantalla con el diseño de escritorio, para que el PDF salga igual desde el celular
    const caja = document.createElement('div');
    caja.className = 'pdf-caja';
    const copia = hoja.cloneNode(true);
    copia.removeAttribute('id');
    // los SVG necesitan ancho y alto explícitos para salir en el PDF (si no, el logo queda en blanco)
    const svgs = hoja.querySelectorAll('svg'), svgsCopia = copia.querySelectorAll('svg');
    svgs.forEach((s, i) => { const r = s.getBoundingClientRect(), k = svgsCopia[i]; if (k && r.width) { k.setAttribute('width', r.width); k.setAttribute('height', r.height); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); } });
    copia.classList.add('pdf');
    // el generador no entiende colores con var(--x) dentro de los SVG (el logo salía en blanco)
    const raiz = getComputedStyle(document.documentElement);
    copia.querySelectorAll('[fill*="var("], [stroke*="var("]').forEach(n => ['fill', 'stroke'].forEach(a => {
      const v = n.getAttribute(a);
      if (v && v.includes('var(')) n.setAttribute(a, v.replace(/var\((--[\w-]+)\)/g, (m, k) => raiz.getPropertyValue(k).trim() || '#e30613'));
    }));
    caja.appendChild(copia);
    document.body.appendChild(caja);
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const blob = await h2p().set({
        margin: [8, 0, 10, 0],
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 2, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.h-tb', '.h-firma', '.h-tot', '.h-sis'] }
      }).from(copia).outputPdf('blob');
      return new File([blob], nombre, { type: 'application/pdf' });
    } finally { caja.remove(); }
  }
  function descargar(file) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function descargarPDF(c, btn) {
    if (btn) { btn.disabled = true; btn.dataset.txt = btn.innerHTML; btn.innerHTML = 'Creando PDF…'; }
    try { descargar(await hacerPDF(c)); SC.ui.toast('PDF descargado'); }
    catch (e) { SC.ui.toast('No se pudo crear el PDF: ' + (e.message || e), 'error'); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.txt; } }
  }
  // 987 654 321 → 51987654321 (código de Perú si no lo tiene)
  function telWsp(t) { let d = String(t || '').replace(/\D/g, ''); if (d.length === 9 && d[0] === '9') d = '51' + d; return d; }
  function marcarEnviada(c) {
    const era = c.estado;
    if (era === 'borrador') c.estado = 'enviada';
    c.enviado = Date.now();
    SC.store.log('Envió por WhatsApp', c.num + ' · ' + c.cliente.nombre);
    SC.store.save();
    if (era === 'borrador') SC.refrescar();
  }

  function whatsapp(c, t) {
    enviarWsp({ titulo: 'Enviar por WhatsApp', archivo: hacerPDF(c), msg: mensaje(c, t), tel: c.cliente.telefono, alEnviar: () => marcarEnviada(c) });
  }

  /* Enviar un PDF por WhatsApp.
     · Celular: el PDF se prepara primero y «Enviar» se activa cuando está listo. El menú de compartir se abre en el
       mismo toque (si se espera, el teléfono lo bloquea). En iPhone, WhatsApp descarta el archivo si va con texto,
       por eso ahí se comparte solo el PDF y el mensaje queda copiado para pegarlo.
     · Computadora: WhatsApp Web no deja adjuntar desde otra página: se abre el chat con el mensaje y se descarga el PDF.
       Si el navegador puede compartir archivos (app de WhatsApp en Windows o Mac), hay un botón para mandarlo directo. */
  const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function puedeCompartirPDF() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } }
  function enviarWsp(o) {
    const movil = matchMedia('(pointer: coarse)').matches && puedeCompartirPDF();
    const app = !movil && puedeCompartirPDF();
    const ios = esIOS();
    let pdf = null, err = null, compartido = null;
    const prep = Promise.resolve(o.archivo).then(f => { pdf = f; }, e => { err = e; });
    const cuerpo = '<pre class="wsp">' + esc(o.msg) + '</pre><p class="pdf-estado" data-estado>' + icon('clock') + 'Preparando el PDF…</p>' + (movil
      ? '<p class="muted">' + icon('info') + ' Al tocar «Enviar» se abre el menú de compartir: elige WhatsApp y el chat del cliente.' + (ios ? ' El mensaje queda copiado: pégalo en el chat junto al PDF.' : '') + '</p>'
      : '<label class="campo wsp-tel"><span>Celular del cliente</span><input name="tel" type="tel" inputmode="tel" value="' + esc(o.tel || '') + '" placeholder="9XX XXX XXX"></label>' +
        '<p class="muted">' + icon('info') + ' «WhatsApp Web» abre el chat con el mensaje y descarga el PDF: arrástralo al chat.' + (app ? ' Si tienes la app de WhatsApp en esta computadora, «App de WhatsApp» manda el PDF directo (el mensaje queda copiado).' : '') + '</p>');
    const botones = [o.bajar ? ['bajar', 'Solo descargar', 'btn-line'] : ['copiar', 'Copiar mensaje', 'btn-line']].concat(app ? [['app', 'App de WhatsApp', 'btn-line']] : [], [['ok', movil ? 'Enviar' : 'WhatsApp Web', 'btn-primary']]);
    const espera = SC.ui.modal(o.titulo, cuerpo, botones);
    const dlg = [...document.querySelectorAll('dialog.modal')].pop();
    const bOk = dlg.querySelector('button[value="ok"]'), bApp = dlg.querySelector('button[value="app"]'), est = dlg.querySelector('[data-estado]');
    if (movil) bOk.disabled = true;
    if (bApp) bApp.disabled = true;
    prep.then(() => {
      if (pdf) { est.innerHTML = icon('check') + 'PDF listo: ' + esc(pdf.name); est.classList.add('ok'); bOk.disabled = false; if (bApp) bApp.disabled = false; }
      else { est.innerHTML = icon('alert') + 'No se pudo crear el PDF: ' + esc((err && err.message) || 'error') + '. Puedes enviar solo el mensaje.'; est.classList.add('mal'); bOk.disabled = false; }
    });
    const copiar = () => { try { if (navigator.clipboard) navigator.clipboard.writeText(o.msg).catch(() => {}); } catch (e) { /* sin portapapeles */ } };
    // se comparte dentro del mismo clic: así el teléfono permite abrir el menú
    const compartir = conTexto => () => {
      if (!pdf) return;
      copiar();
      const datos = { files: [pdf], title: pdf.name.replace(/\.pdf$/, '') };
      if (conTexto) datos.text = o.msg;
      try { compartido = navigator.share(datos); } catch (e) { compartido = Promise.reject(e); }
    };
    if (movil) bOk.addEventListener('click', compartir(!ios));
    if (bApp) bApp.addEventListener('click', compartir(false));

    espera.then(async r => {
      if (r.v === 'bajar') { await prep; if (pdf) descargar(pdf); else SC.ui.toast('No se pudo crear el PDF.', 'error'); return; }
      if (r.v === 'copiar') { (navigator.clipboard ? navigator.clipboard.writeText(o.msg) : Promise.reject()).then(() => SC.ui.toast('Mensaje copiado'), () => SC.ui.toast('No se pudo copiar. Selecciona el texto y cópialo.', 'error')); return; }
      if ((r.v === 'ok' && movil && pdf) || r.v === 'app') {
        try { await compartido; if (o.alEnviar) o.alEnviar(); SC.ui.toast(ios || r.v === 'app' ? 'PDF compartido. El mensaje está copiado: pégalo en el chat.' : 'PDF compartido'); }
        catch (e) {
          if (e && e.name === 'AbortError') return; // cerró el menú sin elegir
          descargar(pdf); SC.ui.toast('El teléfono no dejó compartir (' + ((e && e.message) || e) + '). Se descargó el PDF para que lo adjuntes en WhatsApp.', 'error');
        }
        return;
      }
      if (r.v !== 'ok') return;
      // computadora (o sin PDF): WhatsApp con el mensaje y el PDF descargado
      const tel = telWsp(r.data.get('tel') || o.tel);
      window.open('https://wa.me/' + tel + '?text=' + encodeURIComponent(o.msg), '_blank', 'noopener');
      if (!pdf && !err) await prep;
      if (pdf) { descargar(pdf); SC.ui.toast('PDF descargado: arrástralo al chat de WhatsApp'); }
      if (o.alEnviar) o.alEnviar();
    });
  }

  SC.vistas.cotizaciones = { titulo: 'Cotizaciones', menu: 'Cotizaciones', corto: 'Historial', icono: 'file', render: lista,
    badge: () => SC.store.db.cotizaciones.filter(c => c.estado === 'enviada' && SC.ui.dias(c.creado) >= 3).length };
  SC.vistas.doc = { titulo: 'Cotización', padre: 'cotizaciones', icono: 'file', render: doc };
  SC.cotizaciones = { fila, mensaje, hacerPDF, cabEmpresa, refCliente };
  SC.pdf = { de: pdfDe, descargar, telWsp, enviarWsp, esMovil: () => { try { return matchMedia('(pointer: coarse)').matches && !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } } };
})();
