/* Después de vender: pagos (adelanto y saldo), agenda de instalaciones, constancia de instalación y garantía,
   clientes con su historial y mantenimiento, y control de materiales (stock).
   Todo se guarda dentro de la cotización (pagos, instalacion, mantenimientos) y en db.movimientos (stock). */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, soles, plural, num } = SC.ui;
  const icon = SC.icon;
  const M = SC.motor;

  const DIA = 864e5;
  const MESES_GARANTIA_EQUIPOS = 12, MESES_GARANTIA_INSTALACION = 6, DIAS_MANTENIMIENTO = 182;
  const MEDIOS = ['Efectivo', 'Yape', 'Plin', 'Transferencia', 'Tarjeta'];
  const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const db = () => SC.store.db;
  const quien = () => (SC.sesion ? SC.sesion.nombre : 'Sistema');
  const masMeses = (t, m) => { const d = new Date(t); d.setMonth(d.getMonth() + m); return d.getTime(); };
  const primerNombre = c => (c.cliente.contacto || c.cliente.nombre || '').split(' ')[0];
  const nomEmpresa = () => db().empresa.nombre.replace(' (ficticia)', '');

  /* ===== Pagos ===== */
  const pagado = c => M.r2((c.pagos || []).reduce((a, p) => a + (Number(p.monto) || 0), 0));
  const saldo = c => Math.max(0, M.r2((Number(c.total) || 0) - pagado(c)));
  const porCobrar = () => db().cotizaciones.filter(c => c.estado === 'aceptada' && saldo(c) > 0.009);

  function registrarPago(c) {
    const sugerido = (c.pagos || []).length ? saldo(c) : M.r2(c.total / 2);
    SC.ui.modal('Registrar pago · ' + c.num,
      '<p class="muted">Total ' + soles(c.total) + ' · pagado ' + soles(pagado(c)) + ' · <b>saldo ' + soles(saldo(c)) + '</b></p>' +
      '<div class="campos">' +
      '<label class="campo"><span>Monto (S/)</span><input name="monto" type="number" inputmode="decimal" min="0.01" step="any" required value="' + sugerido + '"></label>' +
      '<label class="campo"><span>Medio de pago</span><select name="medio">' + MEDIOS.map(m => '<option>' + m + '</option>').join('') + '</select></label>' +
      '<label class="campo"><span>Fecha</span><input name="fecha" type="date" value="' + SC.ui.fechaInput(Date.now()) + '"></label>' +
      '<label class="campo"><span>Nota <small>(opcional)</small></span><input name="nota" placeholder="Ej.: adelanto 50 %"></label></div>',
      [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Guardar pago', 'btn-primary']]).then(r => {
      if (r.v !== 'ok') return;
      const monto = M.r2(Number(r.data.get('monto')) || 0);
      if (monto <= 0) { SC.ui.toast('Escribe un monto mayor a 0.', 'error'); return; }
      c.pagos = c.pagos || [];
      const t = r.data.get('fecha') ? SC.ui.deFechaInput(r.data.get('fecha'), new Date().toTimeString().slice(0, 5)) : Date.now();
      c.pagos.push({ id: uid(), t, monto, medio: r.data.get('medio'), nota: String(r.data.get('nota') || '').trim(), usuario: quien() });
      c.actualizado = Date.now();
      SC.store.log('Registró un pago', c.num + ' · ' + soles(monto) + ' · ' + r.data.get('medio'));
      SC.store.save();
      SC.ui.toast(saldo(c) > 0 ? 'Pago guardado. Falta cobrar ' + soles(saldo(c)) : 'Pago guardado. ¡Cotización pagada completa!');
      SC.refrescar();
    });
  }
  function quitarPago(c, id) {
    const p = (c.pagos || []).find(x => x.id === id);
    if (!p) return;
    SC.ui.modal('¿Quitar este pago?', '<p>' + soles(p.monto) + ' · ' + esc(p.medio) + ' · ' + SC.ui.fecha(p.t) + '</p>', [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Quitar', 'btn-primary']]).then(r => {
      if (r.v !== 'ok') return;
      c.pagos = c.pagos.filter(x => x.id !== id); c.actualizado = Date.now();
      SC.store.log('Quitó un pago', c.num + ' · ' + soles(p.monto)); SC.store.save(); SC.refrescar();
    });
  }

  /* ===== Instalación ===== */
  function estadoInst(c) {
    if (c.estado !== 'aceptada') return null;
    const i = c.instalacion || {};
    if (i.hecha) return 'hecha';
    return i.fecha ? 'programada' : 'sin-programar';
  }
  const tecnicos = () => db().usuarios;

  function programar(c) {
    const i = c.instalacion || {};
    const f = i.fecha || (Date.now() + DIA);
    SC.ui.modal((i.fecha ? 'Reprogramar' : 'Programar') + ' instalación · ' + c.num,
      '<p class="muted">' + esc(c.cliente.nombre) + ' · ' + esc([c.cliente.direccion, c.cliente.distrito].filter(Boolean).join(', ') || 'Dirección por confirmar') + '</p><div class="campos">' +
      '<label class="campo"><span>Día</span><input name="dia" type="date" required value="' + SC.ui.fechaInput(f) + '"></label>' +
      '<label class="campo"><span>Hora</span><input name="hora" type="time" value="' + (i.fecha ? new Date(i.fecha).toTimeString().slice(0, 5) : '09:00') + '"></label>' +
      '<label class="campo"><span>Técnico</span><select name="tecnico">' + tecnicos().map(u => '<option value="' + esc(u.id) + '"' + ((i.tecnico || c.tecnico) === u.id ? ' selected' : '') + '>' + esc(u.nombre) + '</option>').join('') + '</select></label>' +
      '<label class="campo"><span>Nota <small>(opcional)</small></span><input name="nota" value="' + esc(i.nota || '') + '" placeholder="Ej.: llevar escalera de 6 m"></label></div>',
      [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Guardar', 'btn-primary']]).then(r => {
      if (r.v !== 'ok' || !r.data.get('dia')) return;
      c.instalacion = Object.assign({}, i, { fecha: SC.ui.deFechaInput(r.data.get('dia'), r.data.get('hora')), tecnico: r.data.get('tecnico'), nota: String(r.data.get('nota') || '').trim() });
      c.actualizado = Date.now();
      const u = SC.store.usuario(c.instalacion.tecnico);
      SC.store.log('Programó una instalación', c.num + ' · ' + SC.ui.fecha(c.instalacion.fecha) + ' ' + SC.ui.hora(c.instalacion.fecha) + (u ? ' · ' + u.nombre : ''));
      SC.store.save();
      SC.ui.toast('Instalación programada para el ' + SC.ui.fechaLarga(c.instalacion.fecha));
      SC.refrescar();
    });
  }

  function terminar(c) {
    SC.ui.modal('Instalación terminada · ' + c.num,
      '<p class="muted">Se guarda la fecha de hoy: desde hoy cuenta la garantía y el próximo mantenimiento.</p>' +
      '<label class="campo"><span>Fotos de la instalación <small>(hasta 4, opcional)</small></span><input name="fotos" type="file" accept="image/*" multiple></label>' +
      '<label class="campo"><span>Observaciones <small>(opcional)</small></span><textarea name="nota" rows="2" placeholder="Ej.: se dejó el DVR en el almacén, contraseña entregada al cliente"></textarea></label>' +
      '<label class="check"><input type="checkbox" name="stock" checked><span>Descontar los equipos y materiales del stock</span></label>',
      [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Guardar', 'btn-primary']]).then(async r => {
      if (r.v !== 'ok') return;
      const archivos = r.data.getAll('fotos').filter(f => f && f.size).slice(0, 4);
      let fotos = [];
      try { fotos = await Promise.all(archivos.map(f => SC.ui.reducirImagen(f, 900, 900, 'image/jpeg', 0.62))); }
      catch (e) { SC.ui.toast('Una de las fotos no se pudo leer; se guardó sin ella.', 'error'); }
      const ahora = Date.now();
      c.instalacion = Object.assign({ fecha: ahora, tecnico: SC.sesion.usuarioId }, c.instalacion || {}, { hecha: ahora, nota: String(r.data.get('nota') || '').trim() || (c.instalacion || {}).nota || '', fotos: ((c.instalacion || {}).fotos || []).concat(fotos).slice(0, 4) });
      c.actualizado = ahora;
      if (r.data.get('stock') && !(db().movimientos || []).some(m => m.cot === c.id)) descontar(c);
      SC.store.log('Terminó una instalación', c.num + ' · ' + c.cliente.nombre);
      SC.store.save();
      SC.refrescar();
      SC.ui.toast('Instalación registrada. Ya puedes enviar la constancia de garantía.');
      constancia(c);
    });
  }

  /* ===== Materiales (stock) ===== */
  const conStock = i => i.cat !== 'Mano de obra' && i.cat !== 'Extra';
  function stock(cod) { return M.r2((db().movimientos || []).filter(m => m.cod === cod).reduce((a, m) => a + m.cant, 0)); }
  function materialesDe(c) {
    return M.calcular(c, db()).lineas.filter(l => l.grupo === 'equipos' || l.grupo === 'materiales').map(l => ({ cod: l.cod, cant: l.cant }));
  }
  function descontar(c) {
    db().movimientos = db().movimientos || [];
    materialesDe(c).forEach(x => db().movimientos.unshift({ id: uid(), t: Date.now(), cod: x.cod, cant: -x.cant, motivo: 'Instalación ' + c.num + ' · ' + c.cliente.nombre, cot: c.id, usuario: quien() }));
  }
  function movimiento(cod, cant, motivo) {
    db().movimientos = db().movimientos || [];
    db().movimientos.unshift({ id: uid(), t: Date.now(), cod, cant: M.r2(cant), motivo, cot: '', usuario: quien() });
  }

  /* ===== Mantenimiento ===== */
  function proxMant(c) {
    const i = c.instalacion;
    if (!i || !i.hecha) return null;
    const ult = Math.max(i.hecha, ...(c.mantenimientos || []).map(m => m.t));
    return ult + DIAS_MANTENIMIENTO * DIA;
  }
  const mantPendientes = (diasAntes) => db().cotizaciones.filter(c => { const p = proxMant(c); return p && p - Date.now() < (diasAntes || 0) * DIA; }).sort((a, b) => proxMant(a) - proxMant(b));
  function mantHecho(c) {
    SC.ui.modal('Mantenimiento hecho · ' + c.cliente.nombre, '<label class="campo"><span>Observaciones <small>(opcional)</small></span><input name="nota" placeholder="Ej.: limpieza de lentes y cambio de conector"></label>',
      [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Guardar', 'btn-primary']]).then(r => {
      if (r.v !== 'ok') return;
      c.mantenimientos = (c.mantenimientos || []).concat({ t: Date.now(), nota: String(r.data.get('nota') || '').trim(), usuario: quien() });
      c.actualizado = Date.now();
      SC.store.log('Registró un mantenimiento', c.num + ' · ' + c.cliente.nombre); SC.store.save();
      SC.ui.toast('Mantenimiento guardado. El próximo será el ' + SC.ui.fechaLarga(proxMant(c))); SC.refrescar();
    });
  }

  /* ===== WhatsApp ===== */
  function wsp(tel, msg) { window.open('https://wa.me/' + SC.pdf.telWsp(tel) + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'); }
  const MSG = {
    seguimiento: c => 'Hola ' + primerNombre(c) + ', le saluda ' + nomEmpresa() + '. ¿Pudo revisar la cotización ' + c.num + ' de su sistema de cámaras por ' + soles(c.total) + '? Si tiene alguna duda o quiere ajustar algo, con gusto lo vemos.',
    cobro: c => 'Hola ' + primerNombre(c) + ', le saluda ' + nomEmpresa() + '. Le recuerdo el saldo pendiente de la instalación ' + c.num + ': ' + soles(saldo(c)) + '. Puede pagar por Yape, Plin o transferencia. ¡Gracias!',
    mantenimiento: c => 'Hola ' + primerNombre(c) + ', le saluda ' + nomEmpresa() + '. Ya toca el mantenimiento de sus cámaras (limpieza de lentes, revisión de cables y prueba de la grabación). ¿Qué día le acomoda para pasar?',
    instalacion: c => 'Hola ' + primerNombre(c) + ', le saluda ' + nomEmpresa() + '. Le confirmo la instalación de sus cámaras el ' + SC.ui.fechaLarga(c.instalacion.fecha) + ' a las ' + SC.ui.hora(c.instalacion.fecha) + '. ¡Nos vemos!',
    constancia: c => 'Hola ' + primerNombre(c) + ', le saluda ' + nomEmpresa() + '. Le envío la constancia de instalación y garantía de sus cámaras (' + c.num + '). Guárdela: ahí están las fechas de garantía y del próximo mantenimiento. ¡Gracias por su confianza!'
  };
  function seguimiento(c) {
    wsp(c.cliente.telefono, MSG.seguimiento(c));
    c.seguimiento = Date.now();
    SC.store.log('Hizo seguimiento por WhatsApp', c.num + ' · ' + c.cliente.nombre); SC.store.save();
    SC.refrescar();
  }

  /* ===== Constancia de instalación y garantía (PDF) ===== */
  function constanciaHTML(c) {
    const D = db(), T = D.ajustes.terminos, i = c.instalacion;
    const lineas = M.calcular(c, D).lineas.filter(l => l.grupo === 'equipos');
    const tec = SC.store.usuario(i.tecnico || c.tecnico);
    return '<article class="hoja">' +
      '<header class="h-cab">' + SC.cotizaciones.cabEmpresa(D.empresa) + '<div class="h-num"><b>Constancia de instalación</b><span>' + esc(c.num) + ' · ' + SC.ui.fechaLarga(i.hecha) + '</span></div></header>' +
      '<section class="h-cli"><div><span>Cliente</span><b>' + esc(c.cliente.nombre) + '</b>' + (c.cliente.contacto ? '<span>Atención: ' + esc(c.cliente.contacto) + '</span>' : '') + '</div>' +
      '<div><span>Lugar de instalación</span><b>' + esc([c.cliente.direccion, c.cliente.distrito].filter(Boolean).join(', ') || '—') + '</b>' + (c.cliente.telefono ? '<span>Celular ' + esc(c.cliente.telefono) + '</span>' : '') + '</div></section>' +
      '<section class="h-sis">' + SC.illus(M.SISTEMAS[c.sistema].ill, 44) + '<div><b>Sistema ' + M.SISTEMAS[c.sistema].nombre + ' · ' + plural(c.camaras.length, 'cámara') + ' instaladas y funcionando</b><span>Se configuró el acceso desde el celular del cliente y se explicó el uso del sistema.</span></div></section>' +
      '<div class="gar">' +
      '<div><span>Garantía de equipos</span><b>hasta el ' + SC.ui.fechaLarga(masMeses(i.hecha, MESES_GARANTIA_EQUIPOS)) + '</b><small>' + MESES_GARANTIA_EQUIPOS + ' meses · defectos de fábrica</small></div>' +
      '<div><span>Garantía de instalación</span><b>hasta el ' + SC.ui.fechaLarga(masMeses(i.hecha, MESES_GARANTIA_INSTALACION)) + '</b><small>' + MESES_GARANTIA_INSTALACION + ' meses · cableado, conexiones y configuración</small></div>' +
      '<div><span>Próximo mantenimiento</span><b>' + SC.ui.fechaLarga(proxMant(c)) + '</b><small>Recomendado cada 6 meses</small></div></div>' +
      '<section class="h-puntos"><h3>Puntos instalados</h3><ol>' + c.camaras.map((k, n) => '<li><b>' + esc(k.nombre || 'Cámara ' + (n + 1)) + '</b><span>' + (k.lugar === 'exterior' ? 'Exterior' : 'Interior') + '</span></li>').join('') + '</ol></section>' +
      '<table class="h-tabla"><thead><tr><th>Cant.</th><th>Equipo instalado</th></tr></thead><tbody>' + lineas.map(l => '<tr><td class="num">' + num(l.cant) + ' ' + esc(SC.ui.unidad(l.und, l.cant)) + '</td><td>' + esc(l.desc) + (l.ref ? '<small class="ref">Modelo ' + esc(l.ref) + '</small>' : '') + '</td></tr>').join('') + '</tbody></table>' +
      (i.nota ? '<section class="h-notas"><h3>Observaciones</h3><p>' + esc(i.nota) + '</p></section>' : '') +
      ((i.fotos || []).length ? '<section class="c-fotos"><h3>Fotos de la instalación</h3><div>' + i.fotos.map(f => '<img src="' + f + '" alt="">').join('') + '</div></section>' : '') +
      '<section class="h-term"><h3>Condiciones de la garantía</h3>' + '<div class="h-tb"><ul>' + (T.garantia || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
      ((T.mantenimiento || []).length ? '<div class="h-tb"><h4>Mantenimiento</h4><ul>' + T.mantenimiento.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') + '</section>' +
      '<footer class="h-firma"><div><span>' + esc(tec ? tec.nombre : '') + '</span><small>Técnico · ' + esc(D.empresa.nombre) + '</small></div><div><span>Recibí conforme</span><small>Nombre, DNI y firma del cliente</small></div></footer>' +
      '</article>';
  }
  const nombreConst = c => 'Constancia ' + c.num + ' - ' + String(c.cliente.nombre || 'cliente').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 40) + '.pdf';
  async function archivoConstancia(c) {
    const caja = document.createElement('div');
    caja.className = 'pdf-caja';
    caja.innerHTML = constanciaHTML(c);
    document.body.appendChild(caja);
    try { return await SC.pdf.de(caja.firstElementChild, nombreConst(c)); } finally { caja.remove(); }
  }
  // Se crea el PDF primero y luego se pregunta: así el botón «Enviar» abre el menú de compartir del celular sin bloqueo
  async function constancia(c) {
    if (estadoInst(c) !== 'hecha') return;
    SC.ui.toast('Preparando la constancia…', 'info');
    let f;
    try { f = await archivoConstancia(c); }
    catch (e) { SC.ui.toast('No se pudo crear la constancia: ' + (e.message || e), 'error'); return; }
    const movil = SC.pdf.esMovil();
    const msg = MSG.constancia(c);
    SC.ui.modal('Constancia lista', '<p>' + esc(f.name) + '</p><pre class="wsp">' + esc(msg) + '</pre>' + (movil ? '' : '<p class="muted">' + icon('info') + ' Se descarga el PDF y se abre WhatsApp con el mensaje. Arrastra el PDF al chat.</p>'),
      [['bajar', 'Solo descargar', 'btn-line'], ['ok', 'Enviar por WhatsApp', 'btn-primary']]).then(async r => {
      if (r.v === 'bajar') { SC.pdf.descargar(f); return; }
      if (r.v !== 'ok') return;
      if (movil) {
        try { await navigator.share({ files: [f], text: msg, title: 'Constancia ' + c.num }); }
        catch (e) { if (!e || e.name !== 'AbortError') { SC.pdf.descargar(f); SC.ui.toast('No se pudo abrir el menú de compartir. Se descargó el PDF.', 'error'); } }
      } else { wsp(c.cliente.telefono, msg); SC.pdf.descargar(f); }
      SC.store.log('Envió la constancia de instalación', c.num + ' · ' + c.cliente.nombre); SC.store.save();
    });
  }

  /* ===== Panel en la cotización (aceptada): instalación y pagos ===== */
  function panelDoc(c) {
    if (c.estado !== 'aceptada') return '';
    const est = estadoInst(c), i = c.instalacion || {};
    const tec = i.tecnico ? SC.store.usuario(i.tecnico) : null;
    const dueno = SC.sesion.dueno;
    const inst = est === 'hecha'
      ? '<p><b>Instalada el ' + SC.ui.fechaLarga(i.hecha) + '</b>' + (tec ? ' por ' + esc(SC.ui.nombreCorto(tec.nombre)) : '') + '. Próximo mantenimiento: ' + SC.ui.fechaLarga(proxMant(c)) + '.</p>' +
        '<div class="fila"><button type="button" class="btn btn-primary btn-sm" data-op="constancia">' + icon('shield') + 'Constancia de garantía</button><button type="button" class="btn btn-line btn-sm" data-op="mant">' + icon('check') + 'Mantenimiento hecho</button></div>'
      : est === 'programada'
        ? '<p><b>' + SC.ui.fechaLarga(i.fecha) + ' · ' + SC.ui.hora(i.fecha) + '</b>' + (tec ? ' · ' + esc(SC.ui.nombreCorto(tec.nombre)) : '') + (i.nota ? ' · ' + esc(i.nota) : '') + '</p>' +
          '<div class="fila"><button type="button" class="btn btn-ok btn-sm" data-op="terminar">' + icon('check') + 'Terminada</button><button type="button" class="btn btn-line btn-sm" data-op="programar">' + icon('clock') + 'Reprogramar</button><button type="button" class="btn btn-ghost btn-sm" data-op="confirmar">' + icon('whatsapp') + 'Confirmar al cliente</button></div>'
        : '<p class="muted">Todavía no tiene fecha.</p><div class="fila"><button type="button" class="btn btn-primary btn-sm" data-op="programar">' + icon('clock') + 'Programar instalación</button><button type="button" class="btn btn-line btn-sm" data-op="terminar">' + icon('check') + 'Ya está instalada</button></div>';
    const pagos = !dueno ? '' : '<div class="op-b"><h3>' + icon('tag') + 'Pagos</h3>' +
      '<div class="op-pago"><span>Total <b class="num">' + soles(c.total) + '</b></span><span>Pagado <b class="num">' + soles(pagado(c)) + '</b></span><span class="' + (saldo(c) > 0 ? 'debe' : 'ok') + '">' + (saldo(c) > 0 ? 'Saldo' : 'Pagado completo') + ' <b class="num">' + soles(saldo(c)) + '</b></span></div>' +
      ((c.pagos || []).length ? '<ul class="op-lista">' + c.pagos.map(p => '<li><span class="num">' + SC.ui.fecha(p.t) + '</span><span>' + esc(p.medio) + (p.nota ? ' · ' + esc(p.nota) : '') + '</span><b class="num">' + soles(p.monto) + '</b><button type="button" class="btn btn-ghost btn-icon btn-sm" data-op="quitar-pago" data-id="' + esc(p.id) + '" aria-label="Quitar pago">' + icon('trash') + '</button></li>').join('') + '</ul>' : '') +
      '<div class="fila">' + (saldo(c) > 0 ? '<button type="button" class="btn btn-primary btn-sm" data-op="pago">' + icon('plus') + 'Registrar pago</button><button type="button" class="btn btn-ghost btn-sm" data-op="cobrar">' + icon('whatsapp') + 'Recordar saldo</button>' : '') + '</div></div>';
    return '<section class="op no-print"><div class="op-b"><h3>' + icon('clock') + 'Instalación</h3>' + inst + '</div>' + pagos + '</section>';
  }
  function accion(op, c, btn) {
    if (op === 'pago') registrarPago(c);
    if (op === 'quitar-pago') quitarPago(c, btn.dataset.id);
    if (op === 'cobrar') wsp(c.cliente.telefono, MSG.cobro(c));
    if (op === 'programar') programar(c);
    if (op === 'terminar') terminar(c);
    if (op === 'confirmar') wsp(c.cliente.telefono, MSG.instalacion(c));
    if (op === 'constancia') constancia(c);
    if (op === 'mant') mantHecho(c);
    if (op === 'mant-wsp') { wsp(c.cliente.telefono, MSG.mantenimiento(c)); c.mantAviso = Date.now(); SC.store.log('Ofreció mantenimiento', c.num + ' · ' + c.cliente.nombre); SC.store.save(); SC.refrescar(); }
    if (op === 'seguir') seguimiento(c);
    if (op === 'abrir') SC.ir('doc', { id: c.id });
  }
  // delega los botones [data-op] de cualquier vista (cada uno va dentro de un elemento con data-cot)
  function enlazar(el) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-op]');
      if (!b) return;
      const holder = b.closest('[data-cot]');
      const c = holder ? SC.store.cot(holder.dataset.cot) : null;
      if (!c) return;
      e.preventDefault(); e.stopPropagation();
      accion(b.dataset.op, c, b);
    });
  }

  /* ===== Vista: Instalaciones (agenda) ===== */
  const diaTxt = t => { const d = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DIA); return d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d === -1 ? 'Ayer' : SC.ui.fechaLarga(t); };
  const mapa = c => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([c.cliente.direccion, c.cliente.distrito, 'Lima'].filter(Boolean).join(', '));
  function tarjeta(c, extra) {
    const i = c.instalacion || {}, tec = i.tecnico ? SC.store.usuario(i.tecnico) : null, est = estadoInst(c);
    return '<li class="tj" data-cot="' + esc(c.id) + '"><div class="tj-h"><b>' + esc(c.cliente.nombre) + '</b><span class="num">' + esc(c.num) + '</span></div>' +
      '<p>' + SC.ui.sistemaTag(c.sistema) + ' ' + plural(c.camaras.length, 'cámara') + ' · ' + esc([c.cliente.direccion, c.cliente.distrito].filter(Boolean).join(', ') || 'Sin dirección') + '</p>' +
      (est === 'programada' ? '<p class="tj-f">' + icon('clock') + '<b>' + diaTxt(i.fecha) + ' · ' + SC.ui.hora(i.fecha) + '</b>' + (tec ? ' · ' + esc(SC.ui.nombreCorto(tec.nombre)) : '') + (i.nota ? ' · ' + esc(i.nota) : '') + '</p>' : '') +
      (est === 'hecha' ? '<p class="tj-f">' + icon('check') + 'Instalada el ' + SC.ui.fecha(i.hecha) + (tec ? ' · ' + esc(SC.ui.nombreCorto(tec.nombre)) : '') + '</p>' : '') +
      (extra || '') +
      '<div class="fila">' +
      (est === 'sin-programar' ? '<button type="button" class="btn btn-primary btn-sm" data-op="programar">' + icon('clock') + 'Programar</button>' : '') +
      (est === 'programada' ? '<button type="button" class="btn btn-ok btn-sm" data-op="terminar">' + icon('check') + 'Terminada</button><button type="button" class="btn btn-line btn-sm" data-op="programar">Reprogramar</button>' : '') +
      (est === 'hecha' ? '<button type="button" class="btn btn-line btn-sm" data-op="constancia">' + icon('shield') + 'Constancia</button>' : '') +
      '<a class="btn btn-ghost btn-sm" href="' + mapa(c) + '" target="_blank" rel="noopener">' + icon('pin') + 'Cómo llegar</a>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-op="abrir">' + icon('file') + 'Cotización</button></div></li>';
  }
  function vistaInstalaciones(el) {
    const cs = db().cotizaciones.filter(c => c.estado === 'aceptada');
    const sin = cs.filter(c => estadoInst(c) === 'sin-programar').sort((a, b) => (a.cerrado || a.creado) - (b.cerrado || b.creado));
    const prog = cs.filter(c => estadoInst(c) === 'programada').sort((a, b) => a.instalacion.fecha - b.instalacion.fecha);
    const hechas = cs.filter(c => estadoInst(c) === 'hecha' && Date.now() - c.instalacion.hecha < 45 * DIA).sort((a, b) => b.instalacion.hecha - a.instalacion.hecha);
    const lista = (xs, vacio) => xs.length ? '<ul class="tjs">' + xs.map(c => tarjeta(c)).join('') + '</ul>' : '<p class="muted">' + vacio + '</p>';
    el.innerHTML =
      '<section class="sec"><div class="sec-h"><h2>Programadas <span class="cuenta num">' + prog.length + '</span></h2><p>Ordenadas por fecha</p></div>' + lista(prog, 'No hay instalaciones programadas.') + '</section>' +
      '<section class="sec"><div class="sec-h"><h2>Por programar <span class="cuenta num">' + sin.length + '</span></h2><p>Cotizaciones aceptadas sin fecha de instalación</p></div>' + lista(sin, 'Todas las ventas tienen fecha. ¡Bien!') + '</section>' +
      '<section class="sec"><div class="sec-h"><h2>Terminadas · últimos 45 días</h2></div>' + lista(hechas, 'Todavía no hay instalaciones terminadas.') + '</section>';
    enlazar(el);
  }

  /* ===== Vista: Clientes ===== */
  const clave = c => { const t = String(c.cliente.telefono || '').replace(/\D/g, ''); return t.length >= 7 ? 't' + t.slice(-9) : 'n' + String(c.cliente.nombre || '').trim().toLowerCase(); };
  function clientes() {
    const g = {};
    db().cotizaciones.forEach(c => {
      const k = clave(c);
      const x = g[k] || (g[k] = { k, cots: [], cliente: c.cliente, ultima: 0 });
      x.cots.push(c);
      if (c.creado > x.ultima) { x.ultima = c.creado; x.cliente = c.cliente; }
    });
    return Object.values(g).map(x => {
      const acep = x.cots.filter(c => c.estado === 'aceptada');
      const mant = acep.map(proxMant).filter(Boolean).sort((a, b) => a - b)[0] || null;
      return Object.assign(x, { comprado: acep.reduce((a, c) => a + c.total, 0), debe: acep.reduce((a, c) => a + saldo(c), 0), mant, acep: acep.length });
    }).sort((a, b) => b.ultima - a.ultima);
  }
  let busca = '';
  function vistaClientes(el) {
    const todos = clientes();
    const pintar = () => {
      const q = busca.trim().toLowerCase();
      const xs = todos.filter(x => !q || (x.cliente.nombre + ' ' + x.cliente.contacto + ' ' + x.cliente.telefono + ' ' + x.cliente.distrito).toLowerCase().includes(q));
      el.querySelector('#cli-lista').innerHTML = xs.length ? xs.map(x => '<li class="cli"><details><summary>' + SC.ui.avatar(x.cliente.nombre) +
        '<div class="cli-n"><b>' + esc(x.cliente.nombre) + '</b><span>' + esc([x.cliente.telefono, x.cliente.distrito].filter(Boolean).join(' · ')) + '</span></div>' +
        '<div class="cli-d"><span>' + plural(x.cots.length, 'cotización', 'cotizaciones') + (x.acep ? ' · ' + plural(x.acep, 'compra') : '') + '</span>' +
        (x.comprado ? '<b class="num">' + soles(x.comprado, 0) + '</b>' : '') +
        (x.debe > 0.009 ? '<em class="debe">Debe ' + soles(x.debe) + '</em>' : '') +
        (x.mant ? '<em class="' + (x.mant < Date.now() ? 'debe' : 'mant') + '">Mantenimiento ' + (x.mant < Date.now() ? 'vencido' : SC.ui.fecha(x.mant)) + '</em>' : '') + '</div></summary>' +
        '<div class="cli-c"><ul class="cots">' + x.cots.sort((a, b) => b.creado - a.creado).map(SC.cotizaciones.fila).join('') + '</ul>' +
        (x.cliente.telefono ? '<a class="btn btn-line btn-sm" href="https://wa.me/' + SC.pdf.telWsp(x.cliente.telefono) + '" target="_blank" rel="noopener">' + icon('whatsapp') + 'Escribirle</a>' : '') + '</div></details></li>').join('')
        : SC.ui.vacio('user', 'Sin clientes', q ? 'Nadie coincide con «' + busca + '».' : 'Cuando guardes una cotización, el cliente aparece aquí.');
    };
    el.innerHTML = '<div class="fila entre lista-h"><label class="buscar">' + icon('search') + '<input type="search" placeholder="Buscar por nombre, celular o distrito" value="' + esc(busca) + '" aria-label="Buscar cliente"></label>' +
      '<span class="muted">' + plural(todos.length, 'cliente') + ' · ' + plural(todos.filter(x => x.acep).length, 'con compra', 'con compra') + '</span></div><ul class="clis" id="cli-lista"></ul>';
    pintar();
    el.querySelector('input[type=search]').addEventListener('input', e => { busca = e.target.value; pintar(); });
  }

  /* ===== Vista: Materiales (stock) ===== */
  function necesarios() {
    const n = {};
    db().cotizaciones.filter(c => estadoInst(c) === 'programada' || estadoInst(c) === 'sin-programar').forEach(c => materialesDe(c).forEach(x => { n[x.cod] = M.r2((n[x.cod] || 0) + x.cant); }));
    return n;
  }
  function vistaMateriales(el) {
    const D = db();
    const nec = necesarios();
    const usado = {};
    (D.movimientos || []).filter(m => m.cant < 0 && Date.now() - m.t < 30 * DIA).forEach(m => { usado[m.cod] = M.r2((usado[m.cod] || 0) - m.cant); });
    const items = D.catalogo.filter(conStock).map(i => ({ i, st: stock(i.cod), nec: nec[i.cod] || 0, uso: usado[i.cod] || 0 }));
    const faltan = items.filter(x => x.nec > x.st);
    const visibles = items.filter(x => x.st || x.nec || x.uso);
    const fila = x => '<tr' + (x.nec > x.st ? ' class="falta"' : '') + '><td><b>' + esc(x.i.desc) + '</b><small>' + esc(x.i.cod) + '</small></td><td class="num r">' + num(x.st) + ' <small>' + esc(SC.ui.unidad(x.i.und, x.st)) + '</small></td><td class="num r">' + (x.nec ? num(x.nec) : '—') + '</td><td class="num r">' + (x.nec > x.st ? '<b>' + num(M.r2(x.nec - x.st)) + '</b>' : '—') + '</td><td class="num r">' + (x.uso ? num(x.uso) : '—') + '</td><td class="r"><button type="button" class="btn btn-ghost btn-sm" data-mov="' + esc(x.i.cod) + '">Ingresar</button></td></tr>';
    el.innerHTML =
      '<div class="fila entre lista-h"><p class="muted">El stock baja solo cuando una instalación se marca como terminada. Las compras las ingresas tú.</p>' +
      '<button type="button" class="btn btn-primary" data-mov="">' + icon('plus') + 'Registrar compra</button></div>' +
      (faltan.length ? '<ul class="avisos"><li class="av av-warn">' + icon('alert') + '<span>Para las instalaciones pendientes te faltan <b>' + plural(faltan.length, 'producto') + '</b>: ' + esc(faltan.slice(0, 4).map(x => x.i.desc.split(' · ')[0] + ' (' + num(M.r2(x.nec - x.st)) + ')').join(', ')) + (faltan.length > 4 ? '…' : '') + '</span></li></ul>' : '') +
      '<section class="sec caja"><table class="tabla-stock"><thead><tr><th>Producto</th><th class="r">En stock</th><th class="r">Para pendientes</th><th class="r">Falta comprar</th><th class="r">Usado 30 días</th><th></th></tr></thead><tbody>' +
      (visibles.length ? visibles.sort((a, b) => (b.nec - b.st) - (a.nec - a.st)).map(fila).join('') : '<tr><td colspan="6" class="muted">Todavía no hay movimientos. Registra tus compras para empezar a controlar el stock.</td></tr>') +
      '</tbody></table></section>' +
      '<section class="sec"><div class="sec-h"><h2>Últimos movimientos</h2></div>' + ((D.movimientos || []).length ? '<ul class="linea">' + D.movimientos.slice(0, 30).map(m => { const it = SC.store.item(m.cod); return '<li><time>' + SC.ui.cuando(m.t) + '</time><span><b class="num">' + (m.cant > 0 ? '+' : '') + num(m.cant) + '</b> ' + esc(it ? it.desc : m.cod) + ' · ' + esc(m.motivo) + '</span>' + (SC.sesion.dueno && !m.cot ? '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-borra="' + esc(m.id) + '" aria-label="Borrar movimiento">' + icon('trash') + '</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="muted">Sin movimientos.</p>') + '</section>';

    el.addEventListener('click', e => {
      const b = e.target.closest('[data-mov]');
      if (b) { ingresar(b.dataset.mov); return; }
      const d = e.target.closest('[data-borra]');
      if (d) {
        D.movimientos = D.movimientos.filter(m => m.id !== d.dataset.borra);
        if (SC.store.nube) D.movBorrados = (D.movBorrados || []).concat(d.dataset.borra);
        SC.store.save(); SC.refrescar();
      }
    });
  }
  function ingresar(cod) {
    const D = db();
    const ops = D.catalogo.filter(conStock);
    SC.ui.modal('Registrar compra o ajuste',
      '<div class="campos"><label class="campo"><span>Producto</span><select name="cod">' + ops.map(i => '<option value="' + esc(i.cod) + '"' + (i.cod === cod ? ' selected' : '') + '>' + esc(i.desc) + ' · stock ' + num(stock(i.cod)) + '</option>').join('') + '</select></label>' +
      '<label class="campo"><span>Tipo</span><select name="tipo"><option value="compra">Compra (suma al stock)</option><option value="conteo">Conteo: lo que hay ahora</option><option value="salida">Salida (pérdida, préstamo, garantía)</option></select></label>' +
      '<label class="campo"><span>Cantidad</span><input name="cant" type="number" inputmode="decimal" min="0" step="any" required value="1"></label>' +
      '<label class="campo"><span>Nota <small>(opcional)</small></span><input name="nota" placeholder="Ej.: factura de Hikvision Perú"></label></div>',
      [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Guardar', 'btn-primary']]).then(r => {
      if (r.v !== 'ok') return;
      const c = r.data.get('cod'), tipo = r.data.get('tipo'), cant = Number(r.data.get('cant'));
      if (!(cant >= 0)) { SC.ui.toast('Escribe una cantidad válida.', 'error'); return; }
      const nota = String(r.data.get('nota') || '').trim();
      const delta = tipo === 'compra' ? cant : tipo === 'salida' ? -cant : M.r2(cant - stock(c));
      if (!delta) { SC.ui.toast('El stock ya estaba en ' + num(cant) + '.'); return; }
      movimiento(c, delta, (tipo === 'compra' ? 'Compra' : tipo === 'salida' ? 'Salida' : 'Conteo de inventario') + (nota ? ' · ' + nota : ''));
      SC.store.log('Movió el stock', c + ' · ' + (delta > 0 ? '+' : '') + num(delta)); SC.store.save();
      SC.ui.toast('Stock de ' + c + ': ' + num(stock(c))); SC.refrescar();
    });
  }

  SC.operacion = { pagado, saldo, porCobrar, estadoInst, proxMant, mantPendientes, panelDoc, accion, enlazar, tarjeta, stock, MSG, DIA, archivoConstancia };
  SC.vistas.instalaciones = { titulo: 'Instalaciones', menu: 'Instalaciones', corto: 'Agenda', icono: 'clock', render: vistaInstalaciones,
    badge: () => db().cotizaciones.filter(c => estadoInst(c) === 'sin-programar').length };
  SC.vistas.clientes = { titulo: 'Clientes', menu: 'Clientes', icono: 'user', render: vistaClientes };
  SC.vistas.materiales = { titulo: 'Materiales y stock', menu: 'Materiales', icono: 'box', render: vistaMateriales };
})();
