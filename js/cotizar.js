/* Nueva cotización: sistema → cliente → cámaras con sus metros → resumen en vivo */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, soles, num, plural } = SC.ui;
  const icon = SC.icon;
  const M = SC.motor;

  const DISTRITOS = ['Ate', 'Barranco', 'Breña', 'Carabayllo', 'Chorrillos', 'Comas', 'Independencia', 'Jesús María', 'La Molina', 'La Victoria', 'Lince', 'Los Olivos', 'Lurín', 'Magdalena', 'Miraflores', 'Pueblo Libre', 'Puente Piedra', 'Rímac', 'San Borja', 'San Isidro', 'San Juan de Lurigancho', 'San Juan de Miraflores', 'San Martín de Porres', 'San Miguel', 'Santa Anita', 'Surco', 'Surquillo', 'Villa El Salvador', 'Villa María del Triunfo', 'Callao'];

  let uid = 0;
  const nuevaCam = (sistema, base, res, audio) => {
    const lugar = (base && base.lugar) || 'interior';
    return { id: 'n' + Date.now().toString(36) + (uid++), nombre: (base && base.nombre) || '', lugar, metros: base && base.metros != null ? base.metros : '', senal: 'buena', altura: false, modelo: M.modeloPorDefecto(sistema, lugar, SC.store.db.ajustes.reglas, res, audio) };
  };
  function borradorVacio() {
    const R = SC.store.db.ajustes.reglas;
    return { sistema: 'dvr', resolucion: R.resolucionDefecto.dvr, memoria: R.wifi.memoria, cliente: { nombre: '', contacto: '', telefono: '', distrito: '', direccion: '' }, camaras: [nuevaCam('dvr')], diasGrabacion: R.grabacion.diasDefecto, extras: [], descuentoPct: 0, notas: '' };
  }
  // nombre comercial de cada resolución
  const RES_TXT = { 2: ['2MP', 'Full HD'], 3: ['3MP', '2K'], 4: ['4MP', '2K'], 5: ['5MP', '3K'], 8: ['8MP', '4K'] };
  const FORMA_TXT = { domo: 'domo · interior', tubo: 'tubo · exterior', turret: 'turret', giratoria: 'giratoria 360°' };
  function borradorEjemplo() {
    const b = borradorVacio();
    b.cliente = { nombre: 'Bodega Don Lucho', contacto: 'Luis Ccori Mamani', telefono: '987 654 321', distrito: 'Los Olivos', direccion: 'Jr. Las Begonias 1450' };
    b.camaras = [
      ['Puerta principal', 'exterior', 12], ['Caja', 'interior', 8], ['Almacén', 'interior', 18], ['Cochera', 'exterior', 26]
    ].map(x => nuevaCam('dvr', { nombre: x[0], lugar: x[1], metros: x[2] }, b.resolucion));
    b.camaras[3].altura = true;
    return b;
  }
  const tieneAlgo = b => b && (b.cliente.nombre || b.camaras.some(c => c.nombre || c.metros !== ''));

  function render(el, params) {
    const db = SC.store.db;
    if (params.get('sim')) { db.borrador = borradorEjemplo(); SC.store.save(); history.replaceState(null, '', location.pathname + location.search + '#/cotizar'); SC.ui.toast('Visita de ejemplo cargada: Bodega Don Lucho, 4 cámaras', 'info'); }
    else if (params.get('id')) {
      const c = SC.store.cot(params.get('id'));
      if (c) { db.borrador = JSON.parse(JSON.stringify({ id: c.id, sistema: c.sistema, resolucion: c.resolucion, memoria: c.memoria, cliente: c.cliente, camaras: c.camaras, diasGrabacion: c.diasGrabacion, canales: c.canales || 0, audio: !!c.audio, canalizacion: c.canalizacion || '', extras: c.extras || [], descuentoPct: c.descuentoPct, notas: c.notas })); SC.store.save(); }
      history.replaceState(null, '', location.pathname + location.search + '#/cotizar');
    } else if (params.get('nueva')) {
      history.replaceState(null, '', location.pathname + location.search + '#/cotizar');
      if (tieneAlgo(db.borrador)) {
        SC.ui.modal('¿Empezar una cotización nueva?', '<p>Se borrará lo que escribiste y no guardaste.</p>', [['cancelar', 'Seguir con la actual', 'btn-line'], ['ok', 'Empezar de nuevo', 'btn-primary']]).then(r => { if (r.v === 'ok') { db.borrador = borradorVacio(); SC.store.save(); } pintar(el); });
        return pintar(el);
      }
      db.borrador = borradorVacio(); SC.store.save();
    }
    if (!db.borrador) { db.borrador = borradorVacio(); SC.store.save(); }
    pintar(el);
    // enlace para presentar: #/cotizar?sim=1&porque=CAB-01 abre la explicación de esa línea
    const cod = params.get('porque');
    if (cod) { const d = el.querySelector('#resumen [data-cod="' + cod + '"] details'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } }
  }

  function pintar(el) {
    const db = SC.store.db, b = db.borrador, R = db.ajustes.reglas;
    const sis = b.sistema;
    const S = M.SISTEMAS;
    const editando = b.id ? SC.store.cot(b.id) : null;

    const sistemas = Object.keys(S).map(k => '<button type="button" class="sis-op" role="radio" aria-checked="' + (k === sis) + '" data-sis="' + k + '">' +
      SC.illus(S[k].ill, 56) + '<span class="sis-t"><b>' + S[k].nombre + '</b><span>' + S[k].corto + '</span></span>' + (k === 'dvr' ? '<em class="sis-rec">Recomendado</em>' : '') + '</button>').join('');

    const nota = sis === 'wifi'
      ? '<p class="sis-nota riesgo">' + icon('alert') + '<span><b>La grabación va dentro de cada cámara.</b> Si la roban o se malogra, se pierde lo grabado. Necesita tomacorriente a ' + num(R.wifi.metrosIncluidos) + ' m o menos y buena señal WiFi.</span></p>'
      : '<p class="sis-nota">' + icon('shield') + '<span><b>La grabación queda en una sola base</b> con disco duro. Desde ahí sale un cable a cada cámara' + (sis === 'nvr' ? ', que también le da energía (PoE). Máximo ' + R.cableado.limiteNVR + ' m por tramo.' : '. Con balun, hasta ' + R.cableado.limiteDVR + ' m por tramo.') + '</span></p>';

    // calidad de imagen (DVR/NVR) o memoria por cámara (WiFi)
    const res = b.resolucion || R.resolucionDefecto[sis];
    const calidad = sis === 'wifi' ? '' : '<div class="calidad"><span class="lbl">Calidad de imagen <small>(cambia el modelo de todas las cámaras: domo adentro, tubo afuera)</small></span><div class="seg" role="group" aria-label="Calidad de imagen">' +
      M.resoluciones(sis, R).map(r => '<button type="button" data-res="' + r + '" aria-pressed="' + (r === Number(res)) + '"><b>' + RES_TXT[r][0] + '</b><small>' + RES_TXT[r][1] + '</small></button>').join('') + '</div></div>';
    // audio: cámaras con micrófono para escuchar lo que pasa (las Tapo WiFi ya lo traen)
    const hay = M.hayAudio(sis, R, res);
    const audio = sis === 'wifi'
      ? '<p class="sis-nota">' + icon('info') + '<span><b>Con audio de dos vías:</b> las cámaras Tapo traen micrófono y parlante. Desde el celular se escucha y se puede hablar.</span></p>'
      : '<div class="calidad"><span class="lbl">Audio <small>(¿el cliente quiere escuchar lo que pasa?)</small></span><div class="seg" role="group" aria-label="Audio">' +
        '<button type="button" data-audio="0" aria-pressed="' + !b.audio + '"><b>Sin audio</b><small>solo imagen</small></button>' +
        '<button type="button" data-audio="1" aria-pressed="' + !!b.audio + '"' + (hay ? '' : ' disabled title="No hay modelos con audio en ' + RES_TXT[res][0] + '"') + '><b>Con audio</b><small>' + (hay ? 'cámaras con micrófono' : 'no hay en ' + RES_TXT[res][0]) + '</small></button></div></div>';
    const memorias = db.catalogo.filter(i => i.cat === 'Almacenamiento' && i.gb);
    const memSel = b.memoria || R.wifi.memoria;
    const memoria = sis !== 'wifi' ? '' : '<div class="base">' + SC.illus('sd', 40) + '<div><b>Memoria de cada cámara</b><span>Mientras más grande, más días de grabación antes de grabar encima.</span></div><div class="seg" role="group" aria-label="Memoria por cámara">' +
      memorias.map(mm => '<button type="button" data-mem="' + mm.cod + '" aria-pressed="' + (mm.cod === memSel) + '"><b>' + mm.gb + ' GB</b><small>≈ ' + Math.floor(mm.gb / R.wifi.gbDia) + ' días</small></button>').join('') + '</div></div>';

    const mideHint = sis === 'wifi' ? 'Mide de cada cámara al tomacorriente más cercano.' : 'Mide de punta a punta: de la base a cada cámara, por donde irá el cable.';

    el.innerHTML =
      (editando ? '<p class="editando">' + icon('edit') + 'Estás editando <b>' + esc(editando.num) + '</b> · ' + esc(editando.cliente.nombre) + ' <button type="button" class="btn btn-ghost btn-sm" data-act="soltar">Hacer una nueva</button></p>' : '') +
      '<div class="cot">' +
      '<div class="cot-main">' +
      '<section class="paso" aria-labelledby="p-sis"><div class="paso-h"><h2 id="p-sis">' + paso(1) + 'Tipo de sistema</h2><a class="btn btn-ghost btn-sm" href="img/sistemas-camaras.png" target="_blank" rel="noopener">' + icon('eye') + 'Mostrar al cliente: ¿WiFi, DVR o NVR?</a></div><div class="sistemas" role="radiogroup" aria-labelledby="p-sis">' + sistemas + '</div>' + nota + calidad + audio + '</section>' +

      '<section class="paso" aria-labelledby="p-cli"><h2 id="p-cli">' + paso(2) + 'Cliente</h2><div class="campos">' +
      campo('Nombre o negocio', '<input name="c-nombre" data-cli="nombre" autocomplete="off" value="' + esc(b.cliente.nombre) + '" placeholder="Ej.: Bodega San Martín">', '', 'err-nombre') +
      campo('Celular', '<input type="tel" inputmode="tel" data-cli="telefono" value="' + esc(b.cliente.telefono) + '" placeholder="9XX XXX XXX">') +
      campo('Distrito', '<input data-cli="distrito" list="distritos" value="' + esc(b.cliente.distrito) + '" placeholder="Ej.: Los Olivos"><datalist id="distritos">' + DISTRITOS.map(d => '<option value="' + d + '">').join('') + '</datalist>') +
      campo('Dirección', '<input data-cli="direccion" value="' + esc(b.cliente.direccion) + '" placeholder="Calle y número">') +
      '</div></section>' +

      '<section class="paso" aria-labelledby="p-cam"><div class="paso-h"><h2 id="p-cam">' + paso(3) + 'Cámaras <span class="cuenta num">' + b.camaras.length + '</span></h2><p>' + icon('ruler') + mideHint + '</p></div>' +
      (sis !== 'wifi' ? '<div class="base base-grab" id="base-grab"></div>' : memoria) +
      '<ol class="cams">' + b.camaras.map((c, i) => camHTML(c, i, sis, b.camaras.length)).join('') + '</ol>' +
      '<button type="button" class="btn btn-line agregar" data-act="agregar">' + icon('plus') + 'Agregar cámara</button>' +
      '</section>' +

      '<section class="paso" aria-labelledby="p-ext"><div class="paso-h"><h2 id="p-ext">' + paso(4) + 'Extras <small>(opcional)</small></h2><p>' + icon('plus') + 'Servicios adicionales que pida el cliente, como un tomacorriente nuevo.</p></div><div id="extras">' + extrasHTML(b) + '</div></section>' +

      '<section class="paso"><h2>' + paso(5) + 'Notas para el cliente <small>(opcional)</small></h2><textarea data-notas placeholder="Ej.: El cliente pondrá el tomacorriente de la cochera antes de la instalación.">' + esc(b.notas) + '</textarea></section>' +
      '</div>' +
      '<aside class="resumen" id="resumen" aria-label="Resumen de la cotización"></aside>' +
      '</div>' +
      '<div class="barra-total" id="barra-total"></div>';

    pintarResumen(el);
    enlazar(el);
  }

  const paso = n => '<span class="paso-n num" aria-hidden="true">' + n + '</span>';
  function campo(label, input, ayuda, errId) {
    return '<label class="campo"><span>' + label + '</span>' + input + (ayuda ? '<small>' + ayuda + '</small>' : '') + (errId ? '<small class="err" id="' + errId + '" hidden></small>' : '') + '</label>';
  }

  function camHTML(c, i, sis, total) {
    const db = SC.store.db;
    const modelos = db.catalogo.filter(x => x.cat === M.CAT_CAMARA[sis] && (!x.oculto || x.cod === c.modelo));
    const USO = { interior: 'Para interior', exterior: 'Para exterior', ambos: 'Interior y exterior' };
    const orden = c.lugar === 'exterior' ? ['exterior', 'ambos', 'interior'] : ['interior', 'ambos', 'exterior'];
    const grupos = orden.filter(u => modelos.some(mo => (mo.uso || 'ambos') === u));
    const nom = c.nombre || 'Cámara ' + (i + 1);
    return '<li class="cam" data-i="' + i + '">' +
      '<div class="cam-h"><span class="cam-n num">' + (i + 1) + '</span>' +
      '<input class="cam-nom" data-f="nombre" value="' + esc(c.nombre) + '" placeholder="¿Dónde va? Ej.: Puerta principal" aria-label="Ubicación de la cámara ' + (i + 1) + '">' +
      (total > 1 ? '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-act="quitar" aria-label="Quitar ' + esc(nom) + '">' + icon('trash') + '</button>' : '') + '</div>' +
      '<div class="cam-c">' +
      '<div class="cam-f"><span class="lbl">Lugar</span><div class="seg" role="group" aria-label="Lugar de ' + esc(nom) + '">' +
      '<button type="button" data-lugar="interior" aria-pressed="' + (c.lugar === 'interior') + '">' + icon('home2') + 'Interior</button>' +
      '<button type="button" data-lugar="exterior" aria-pressed="' + (c.lugar === 'exterior') + '">' + icon('tree') + 'Exterior</button></div></div>' +
      '<div class="cam-f"><span class="lbl" id="lm-' + c.id + '">' + (sis === 'wifi' ? 'Al tomacorriente' : 'Desde la base') + '</span><div class="metros">' +
      '<button type="button" class="btn btn-line btn-icon" data-paso="-1" aria-label="Restar 1 metro">' + icon('minus') + '</button>' +
      '<input type="number" inputmode="decimal" min="0" step="0.5" data-f="metros" value="' + esc(c.metros) + '" placeholder="0" aria-labelledby="lm-' + c.id + '">' +
      '<span class="u">m</span><button type="button" class="btn btn-line btn-icon" data-paso="1" aria-label="Sumar 1 metro">' + icon('plus') + '</button></div></div>' +
      (sis === 'wifi' ? '<div class="cam-f"><span class="lbl">Señal WiFi en ese punto</span><div class="seg seg-senal" role="group" aria-label="Señal WiFi de ' + esc(nom) + '">' +
        [['buena', 'Buena', 'wifi'], ['debil', 'Débil', 'wifi'], ['no', 'No llega', 'wifiOff']].map(s => '<button type="button" data-senal="' + s[0] + '" aria-pressed="' + (c.senal === s[0]) + '">' + icon(s[2]) + s[1] + '</button>').join('') + '</div></div>' : '') +
      '</div>' +
      '<div class="cam-cinta">' + SC.ui.cinta(tramo(c, sis)) + '</div>' +
      '<details class="cam-mas"><summary>' + icon('chevD') + 'Modelo y altura<span class="cam-mod">' + esc((db.catalogo.find(x => x.cod === c.modelo) || {}).desc || '') + (c.altura ? ' · a más de 4 m' : '') + '</span></summary><div class="cam-mas-c">' +
      '<label class="campo"><span>Modelo de cámara</span><select data-f="modelo">' + grupos.map((g, gi) => '<optgroup label="' + USO[g] + (gi === 0 && g !== 'ambos' ? ' (recomendado)' : '') + '">' + modelos.filter(mo => (mo.uso || 'ambos') === g).sort((a, b) => (a.mp || 0) - (b.mp || 0) || a.costo - b.costo).map(mo => '<option value="' + mo.cod + '"' + (mo.cod === c.modelo ? ' selected' : '') + '>' + esc(mo.desc) + ' — ' + soles(M.precioVenta(mo, db.ajustes)) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
      '<label class="check"><input type="checkbox" data-f="altura"' + (c.altura ? ' checked' : '') + '><span>Va a más de 4 m de altura <small>(se cobra adicional)</small></span></label>' +
      '</div></details>' +
      '</li>';
  }

  /* Extras: del catálogo (categoría «Extra») u «Otro trabajo» con descripción y precio libres */
  function extrasHTML(b) {
    const db = SC.store.db;
    const cat = db.catalogo.filter(i => i.cat === 'Extra');
    const xs = b.extras || [];
    const filas = xs.map((x, i) => {
      const it = x.cod === 'OTRO' ? null : SC.store.item(x.cod);
      const cant = Number(x.cant) || 1;
      const desc = it
        ? '<span class="ext-desc"><b>' + esc(it.desc) + '</b><small>' + soles(M.precioVenta(it, db.ajustes)) + ' por ' + esc(SC.ui.unidad(it.und, 1)) + '</small></span>'
        : '<span class="ext-desc ext-otro"><input data-xf="desc" value="' + esc(x.desc || '') + '" placeholder="¿Qué trabajo? Ej.: Instalar un timbre" aria-label="Descripción del trabajo adicional">' +
          '<label class="ext-precio"><span>S/</span><input type="number" inputmode="decimal" min="0" step="1" data-xf="precio" value="' + esc(x.precio == null ? '' : x.precio) + '" placeholder="0" aria-label="Precio de cada uno"><small>c/u</small></label></span>';
      const und = it ? SC.ui.unidad(it.und, cant) : 'und';
      return '<li class="ext" data-x="' + i + '">' + desc +
        '<div class="metros ext-cant"><button type="button" class="btn btn-line btn-icon" data-xpaso="-1" aria-label="Restar 1">' + icon('minus') + '</button>' +
        '<input type="number" inputmode="numeric" min="1" step="1" data-xf="cant" value="' + cant + '" aria-label="Cantidad">' +
        '<span class="u">' + esc(und) + '</span><button type="button" class="btn btn-line btn-icon" data-xpaso="1" aria-label="Sumar 1">' + icon('plus') + '</button></div>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-xquitar aria-label="Quitar extra">' + icon('trash') + '</button></li>';
    }).join('');
    return (filas ? '<ul class="exts">' + filas + '</ul>' : '') +
      '<label class="campo ext-add"><span>Agregar un extra</span><select data-xadd><option value="">Elige un servicio…</option>' +
      cat.map(i => '<option value="' + esc(i.cod) + '">' + esc(i.desc) + ' — ' + soles(M.precioVenta(i, db.ajustes)) + ' por ' + esc(SC.ui.unidad(i.und, 1)) + '</option>').join('') +
      '<option value="OTRO">Otro trabajo (escribes la descripción y el precio)</option></select></label>';
  }
  function pintarExtras(el) { const box = el.querySelector('#extras'); if (box) box.innerHTML = extrasHTML(SC.store.db.borrador); }

  /* Todas las cintas usan la misma escala, para comparar los tramos a simple vista */
  function tramo(c, sis) {
    const R = SC.store.db.ajustes.reglas;
    const m = Number(c.metros) || 0;
    const max = Math.max(0, ...SC.store.db.borrador.camaras.map(k => Number(k.metros) || 0));
    return sis === 'wifi' ? { tipo: 'wifi', metros: m, incluidos: R.wifi.metrosIncluidos, maxGrupo: max } : { tipo: sis, metros: m, limite: sis === 'nvr' ? R.cableado.limiteNVR : R.cableado.limiteDVR, maxGrupo: max };
  }

  function baseHTML(b) {
    const db = SC.store.db, R = db.ajustes.reglas, S = M.SISTEMAS;
    const sel = Number(b.diasGrabacion) || R.grabacion.diasDefecto;
    const g0 = M.planGrabacion(b, db, sel);
    return SC.illus(S[b.sistema].ill, 40) + '<div><b>La base (' + S[b.sistema].nombre + ') · ¿cuánto tiempo quiere guardar?</b>' +
      '<span>' + (g0.gbDia ? 'Estas cámaras graban ≈ ' + M.fmt(g0.gbDia) + ' GB al día: 1 TB alcanza para ≈ ' + M.textoDias(g0.diasPorTB) + '. Al llenarse, graba encima de lo más antiguo.' : 'Agrega cámaras para calcular el disco.') + '</span></div>' +
      '<div class="seg" role="group" aria-label="Tiempo de grabación">' +
      R.grabacion.opcionesDias.map(d => {
        const g = M.planGrabacion(b, db, d);
        return '<button type="button" data-dias="' + d + '" aria-pressed="' + (sel === d) + '"><b>' + M.textoDias(d) + '</b><small>' + (g.disco ? (g.alcanza ? 'disco ' + g.disco.tb + ' TB' : 'no alcanza') : '') + '</small></button>';
      }).join('') + '</div>' + canalesHTML(b) + canalHTML(b);
  }
  /* Por dónde va el cable: canaleta, tubo PVC o mixto (canaleta adentro y tubo afuera) */
  function canalHTML(b) {
    const C = SC.store.db.ajustes.reglas.cableado;
    const sel = b.canalizacion || C.canalizacion || 'canaleta';
    const ops = [['canaleta', 'Canaleta', 'tiras de 2 m'], ['tubo', 'Tubo PVC', 'tubos de ' + (C.metrosTubo || 3) + ' m'], ['mixto', 'Mixto', 'tubo solo afuera']];
    return '<div class="canales"><span class="lbl">Protección del cable <small>(por dónde va el cable)</small></span><div class="seg" role="group" aria-label="Protección del cable">' +
      ops.map(o => '<button type="button" data-canal="' + o[0] + '" aria-pressed="' + (o[0] === sel) + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></button>').join('') + '</div></div>';
  }
  /* Canales del grabador: por defecto los justos; el cliente puede pedir más para crecer (ej.: 4 cámaras con DVR de 8) */
  function canalesHTML(b) {
    const n = b.camaras.length, sis = b.sistema;
    const nec = M.canalesNecesarios(sis, n), sel = M.canalesGrabador(b);
    return '<div class="canales"><span class="lbl">Canales del grabador <small>(cuántas cámaras acepta)</small></span><div class="seg" role="group" aria-label="Canales del grabador">' +
      M.OPC_CANALES[sis].map(k => '<button type="button" data-canales="' + k + '" aria-pressed="' + (k === sel) + '"' + (k < nec ? ' disabled title="No alcanza para ' + plural(n, 'cámara') + '"' : '') + '><b>' + k + ' canales</b><small>' + (k < nec ? 'no alcanza' : k === nec ? 'justo' : '+' + (k - n) + ' libres') + '</small></button>').join('') + '</div></div>';
  }

  function pintarResumen(el) {
    const db = SC.store.db, b = db.borrador;
    const bg = el.querySelector('#base-grab');
    if (bg) bg.innerHTML = baseHTML(b);
    const res = M.calcular(b, db);
    const t = res.t;
    const box = el.querySelector('#resumen');
    const grupos = [['equipos', 'Equipos'], ['materiales', 'Materiales'], ['mano', 'Mano de obra'], ['extras', 'Extras']];
    const dueno = SC.sesion.dueno;
    const avisos = res.avisos.length ? '<ul class="avisos">' + res.avisos.map(a => '<li class="av av-' + a.nivel + '">' + icon(a.nivel === 'bad' ? 'alert' : 'info') + '<span>' + esc(a.texto) + '</span></li>').join('') + '</ul>' : '';
    const lineas = res.lineas.length ? grupos.map(g => {
      const ls = res.lineas.filter(l => l.grupo === g[0]);
      if (!ls.length) return '';
      const desc = g[0] === 'mano' && t.descuento ? t.descuento : 0;
      const sub = ls.reduce((a, l) => a + l.subtotal, 0); // ya viene con el descuento
      const lineaDesc = desc ? '<li class="l-descuento"><div><span class="l-cant num">−' + num(t.descPct) + ' %</span><span class="l-desc">Descuento aplicado a la mano de obra</span><span class="l-sub num">Ahorra ' + soles(desc) + '</span></div></li>' : '';
      return '<div class="grupo"><h3><span>' + g[1] + '</span><span class="num">' + soles(sub) + '</span></h3><ul class="lineas">' + ls.map(l =>
        '<li data-cod="' + esc(l.cod) + '"><details><summary><span class="l-cant num">' + num(l.cant) + ' <small>' + esc(SC.ui.unidad(l.und, l.cant)) + '</small></span><span class="l-desc">' + esc(l.desc) + '</span><span class="l-sub num">' + (l.subtotalLista != null ? '<s>' + soles(l.subtotalLista) + '</s>' : '') + soles(l.subtotal) + '</span></summary>' +
        '<div class="porque"><b>Por qué:</b><ul>' + l.porque.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul><span class="num">' + num(l.cant) + ' × ' + soles(l.precio) + (l.precioLista != null ? ' (antes ' + soles(l.precioLista) + ', −' + num(t.descPct) + ' %)' : '') + '</span></div></details></li>').join('') + lineaDesc + '</ul></div>';
    }).join('') : SC.ui.vacio('ruler', 'Agrega una cámara', 'Escribe los metros de cada cámara y aquí aparecen los materiales.');

    box.innerHTML =
      '<div class="res-top"><span class="res-l">Total con IGV</span><span class="res-total num" aria-live="polite">' + soles(t.total) + '</span>' +
      '<span class="res-sub">' + plural(b.camaras.length, 'cámara') + ' · ' + M.SISTEMAS[b.sistema].nombre + ' · valor de venta ' + soles(t.valorVenta) + ' + IGV ' + soles(t.igv) + '</span></div>' +
      avisos + '<div class="res-lineas">' + lineas + '</div>' +
      '<div class="res-desc"><label for="desc">Descuento <small>sobre mano de obra</small></label><div class="desc-in"><input id="desc" type="number" inputmode="decimal" min="0" max="100" step="1" data-desc value="' + esc(b.descuentoPct || '') + '" placeholder="0"><span>%</span></div><span class="num">' + (t.descuento ? '− ' + soles(t.descuento) : '') + '</span></div>' +
      (dueno ? '<div class="interno">' + icon('lock') + '<div><b>Solo tú ves esto</b><span>Costo de equipos y materiales ' + soles(t.costo) + ' · Ganancia ' + soles(t.ganancia) + (t.total ? ' (' + Math.round(t.ganancia / t.total * 100) + ' %)' : '') + '</span></div></div>' : '') +
      '<div class="res-acc"><button type="button" class="btn btn-primary btn-lg" data-act="guardar">' + icon('file') + (b.id ? 'Guardar cambios' : 'Guardar y ver cotización') + '</button></div>';

    el.querySelector('#barra-total').innerHTML = '<div><span>Total con IGV</span><b class="num">' + soles(t.total) + '</b></div>' +
      (res.avisos.some(a => a.nivel === 'bad') ? '<span class="bt-av">' + icon('alert') + plural(res.avisos.filter(a => a.nivel === 'bad').length, 'alerta') + '</span>' : '') +
      '<button type="button" class="btn btn-primary" data-act="ver-resumen">Ver detalle</button>';
    // marca en cada cámara con alerta grave
    el.querySelectorAll('.cam').forEach(li => li.classList.toggle('cam-alerta', res.avisos.some(a => a.cam === Number(li.dataset.i) && a.nivel === 'bad')));
  }

  function enlazar(el) {
    if (el._enlazado) return; // pintar() se llama varias veces sobre el mismo nodo
    el._enlazado = true;
    const db = SC.store.db;
    const b = () => db.borrador;
    let tGuardar;
    const guardarLuego = () => { clearTimeout(tGuardar); tGuardar = setTimeout(() => SC.store.save(), 300); };
    const camDe = t => { const li = t.closest('.cam'); return li ? { li, i: Number(li.dataset.i), c: b().camaras[Number(li.dataset.i)] } : null; };
    const refrescarCam = () => { el.querySelectorAll('.cam').forEach(li => { li.querySelector('.cam-cinta').innerHTML = SC.ui.cinta(tramo(b().camaras[Number(li.dataset.i)], b().sistema)); }); };

    el.addEventListener('click', e => {
      const t = e.target.closest('button, [data-act]');
      if (!t) return;
      const B = b();
      if (t.dataset.sis) {
        if (t.dataset.sis === B.sistema) return;
        B.sistema = t.dataset.sis;
        B.resolucion = db.ajustes.reglas.resolucionDefecto[B.sistema];
        B.camaras.forEach(c => { c.modelo = M.modeloPorDefecto(B.sistema, c.lugar, db.ajustes.reglas, B.resolucion, B.audio); c.senal = c.senal || 'buena'; });
        SC.store.save(); pintar(el);
        el.querySelector('[data-sis="' + B.sistema + '"]').focus();
        return;
      }
      if (t.dataset.res) {
        B.resolucion = Number(t.dataset.res);
        B.camaras.forEach(c => { c.modelo = M.modeloPorDefecto(B.sistema, c.lugar, db.ajustes.reglas, B.resolucion, B.audio); });
        SC.store.save(); pintar(el); el.querySelector('[data-res="' + B.resolucion + '"]').focus(); return;
      }
      if (t.dataset.mem) { B.memoria = t.dataset.mem; SC.store.save(); el.querySelectorAll('[data-mem]').forEach(x => x.setAttribute('aria-pressed', x === t)); pintarResumen(el); return; }
      if (t.dataset.audio) {
        B.audio = t.dataset.audio === '1';
        // cambia el modelo de todas las cámaras al equivalente con (o sin) micrófono
        B.camaras.forEach(c => { c.modelo = M.modeloPorDefecto(B.sistema, c.lugar, db.ajustes.reglas, B.resolucion, B.audio); });
        SC.store.save(); pintar(el); const f = el.querySelector('[data-audio="' + t.dataset.audio + '"]'); if (f) f.focus(); return;
      }
      if (t.dataset.canal) { B.canalizacion = t.dataset.canal; SC.store.save(); pintarResumen(el); const f = el.querySelector('[data-canal="' + B.canalizacion + '"]'); if (f) f.focus(); return; }
      if (t.dataset.canales) { B.canales = Number(t.dataset.canales); SC.store.save(); pintarResumen(el); const f = el.querySelector('[data-canales="' + B.canales + '"]'); if (f) f.focus(); return; }
      if (t.dataset.dias) { B.diasGrabacion = Number(t.dataset.dias); SC.store.save(); pintarResumen(el); const f = el.querySelector('[data-dias="' + B.diasGrabacion + '"]'); if (f) f.focus(); return; }
      const xl = t.closest('.ext');
      if (xl) {
        const i = Number(xl.dataset.x), X = B.extras[i];
        if (t.dataset.xpaso) {
          X.cant = Math.max(1, (Number(X.cant) || 1) + Number(t.dataset.xpaso));
          SC.store.save(); pintarExtras(el); pintarResumen(el);
          const f = el.querySelector('[data-x="' + i + '"] [data-xpaso="' + t.dataset.xpaso + '"]'); if (f) f.focus(); return;
        }
        if (t.hasAttribute('data-xquitar')) { B.extras.splice(i, 1); SC.store.save(); pintarExtras(el); pintarResumen(el); const s = el.querySelector('[data-xadd]'); if (s) s.focus(); return; }
      }
      const x = camDe(t);
      if (x && t.dataset.lugar) { x.c.lugar = t.dataset.lugar; x.c.modelo = M.modeloPorDefecto(B.sistema, x.c.lugar, db.ajustes.reglas, B.resolucion, B.audio); SC.store.save(); x.li.outerHTML = camHTML(x.c, x.i, B.sistema, B.camaras.length); pintarResumen(el); return; }
      if (x && t.dataset.senal) { x.c.senal = t.dataset.senal; SC.store.save(); x.li.querySelectorAll('[data-senal]').forEach(s => s.setAttribute('aria-pressed', s === t)); pintarResumen(el); return; }
      if (x && t.dataset.paso) {
        const v = Math.max(0, (Number(x.c.metros) || 0) + Number(t.dataset.paso));
        x.c.metros = v; x.li.querySelector('[data-f="metros"]').value = v; guardarLuego(); refrescarCam(x); pintarResumen(el); return;
      }
      const act = t.dataset.act;
      if (act === 'agregar') {
        const ult = B.camaras[B.camaras.length - 1];
        B.camaras.push(nuevaCam(B.sistema, { lugar: ult ? ult.lugar : 'interior' }, B.resolucion, B.audio));
        SC.store.save(); pintar(el);
        const ins = el.querySelectorAll('.cam-nom'); ins[ins.length - 1].focus();
        return;
      }
      if (act === 'quitar' && x) { B.camaras.splice(x.i, 1); SC.store.save(); pintar(el); return; }
      if (act === 'soltar') { db.borrador = borradorVacio(); SC.store.save(); pintar(el); return; }
      if (act === 'ver-resumen') { el.querySelector('#resumen').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (act === 'guardar') guardar(el);
    });

    el.addEventListener('input', e => {
      const t = e.target, B = b();
      if (t.dataset.cli) { B.cliente[t.dataset.cli] = t.value; if (t.dataset.cli === 'nombre') { const er = el.querySelector('#err-nombre'); er.hidden = true; t.removeAttribute('aria-invalid'); } guardarLuego(); return; }
      if (t.hasAttribute('data-notas')) { B.notas = t.value; guardarLuego(); return; }
      if (t.hasAttribute('data-desc')) { B.descuentoPct = Math.min(100, Math.max(0, Number(t.value) || 0)); guardarLuego(); const pos = t.selectionStart; pintarResumen(el); const n = el.querySelector('[data-desc]'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) { } return; }
      if (t.dataset.xf) {
        const X = B.extras[Number(t.closest('.ext').dataset.x)];
        if (t.dataset.xf === 'desc') X.desc = t.value;
        else if (t.dataset.xf === 'precio') X.precio = t.value === '' ? '' : Math.max(0, Number(t.value));
        else if (t.value !== '') X.cant = Math.max(1, Math.round(Number(t.value)) || 1);
        guardarLuego(); pintarResumen(el); return;
      }
      const x = camDe(t);
      if (!x) return;
      const f = t.dataset.f;
      if (f === 'nombre') { x.c.nombre = t.value; guardarLuego(); pintarResumen(el); return; }
      if (f === 'metros') { x.c.metros = t.value === '' ? '' : Math.max(0, Number(t.value)); guardarLuego(); refrescarCam(x); pintarResumen(el); return; }
    });
    el.addEventListener('change', e => {
      const t = e.target, x = camDe(t);
      if (t.hasAttribute('data-xadd')) {
        const cod = t.value, B = b();
        if (!cod) return;
        B.extras = B.extras || [];
        const ya = cod !== 'OTRO' && B.extras.find(z => z.cod === cod);
        if (ya) ya.cant = (Number(ya.cant) || 1) + 1;
        else B.extras.push(cod === 'OTRO' ? { cod, desc: '', precio: '', cant: 1 } : { cod, cant: 1 });
        SC.store.save(); pintarExtras(el); pintarResumen(el);
        const nuevo = el.querySelector(cod === 'OTRO' ? '.ext:last-child [data-xf="desc"]' : '[data-xadd]');
        if (nuevo) nuevo.focus();
        return;
      }
      if (t.dataset.xf === 'cant') { pintarExtras(el); return; } // corrige un valor vacío y el plural de la unidad
      if (!x) return;
      if (t.dataset.f === 'modelo') { x.c.modelo = t.value; SC.store.save(); pintarResumen(el); const s = x.li.querySelector('.cam-mod'); const it = SC.store.item(t.value); if (s && it) s.textContent = it.desc + (x.c.altura ? ' · a más de 4 m' : ''); }
      if (t.dataset.f === 'altura') { x.c.altura = t.checked; SC.store.save(); pintarResumen(el); const s = x.li.querySelector('.cam-mod'); const it = SC.store.item(x.c.modelo); if (s && it) s.textContent = it.desc + (x.c.altura ? ' · a más de 4 m' : ''); }
    });
  }

  async function guardar(el) {
    const db = SC.store.db, B = db.borrador;
    if (!B) return;
    if (!B.cliente.nombre.trim()) {
      const er = el.querySelector('#err-nombre'), inp = el.querySelector('[data-cli="nombre"]');
      er.textContent = 'Escribe el nombre del cliente o del negocio para guardar la cotización.'; er.hidden = false;
      inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'err-nombre'); inp.focus();
      inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!B.camaras.length) { SC.ui.toast('Agrega al menos una cámara.', 'error'); return; }
    const res = M.calcular(B, db);
    const ahora = Date.now();
    let cot = B.id ? SC.store.cot(B.id) : null;
    const datos = JSON.parse(JSON.stringify({ sistema: B.sistema, resolucion: B.resolucion, memoria: B.memoria, cliente: B.cliente, camaras: B.camaras.map(c => Object.assign({}, c, { metros: Number(c.metros) || 0 })), diasGrabacion: B.diasGrabacion, canales: B.canales || 0, audio: !!B.audio, canalizacion: B.canalizacion || '', extras: (B.extras || []).filter(z => Number(z.cant) > 0 && (z.cod !== 'OTRO' || Number(z.precio) > 0)), descuentoPct: B.descuentoPct, notas: B.notas }));
    if (cot) {
      Object.assign(cot, datos, { actualizado: ahora, total: res.t.total });
      SC.store.log('Editó una cotización', cot.num + ' · ' + cot.cliente.nombre + ' · ' + soles(cot.total));
    } else {
      let num;
      if (SC.store.nube) {
        const btn = el.querySelector('[data-act="guardar"]');
        if (btn) { if (btn.disabled) return; btn.disabled = true; }
        try { num = await SC.nube.siguienteNum(); }
        catch (e) { if (btn) btn.disabled = false; SC.ui.toast('No se pudo guardar: ' + SC.nube.traducir(e) + ' Tu cotización sigue aquí; inténtalo otra vez.', 'error'); return; }
      } else num = SC.store.nextNum();
      cot = Object.assign({ id: 'q' + ahora.toString(36) + Math.random().toString(36).slice(2, 5), num, creado: ahora, actualizado: ahora, estado: 'borrador', tecnico: SC.sesion.usuarioId }, datos, { total: res.t.total });
      db.cotizaciones.unshift(cot);
      SC.store.log('Creó una cotización', cot.num + ' · ' + cot.cliente.nombre + ' · ' + soles(cot.total));
    }
    db.borrador = null;
    SC.store.save();
    SC.ui.toast(cot.num + ' guardada · ' + soles(cot.total));
    SC.refrescarNav();
    SC.ir('doc', { id: cot.id });
  }

  SC.vistas.cotizar = { titulo: 'Nueva cotización', menu: 'Cotizar', corto: 'Cotizar', icono: 'plus', render };
})();
