/* Motor de cálculo de SecurityLifeCam.
   Reglas PROVISIONALES: las vamos definiendo con el instalador. Todo lo ajustable está en db.ajustes.reglas.
   Entrada: una cotización (sistema + cámaras con metros). Salida: líneas con su porqué, avisos, tramos y totales. */
(function () {
  const SC = (window.SC = window.SC || {});

  const r2 = n => Math.round(n * 100) / 100;
  const IGV = 0.18;

  const SISTEMAS = {
    wifi: { nombre: 'WiFi', ill: 'wifi', corto: 'Graba en la cámara', desc: 'Para 1 a 3 cámaras en interiores o donde no se puede pasar cable.' },
    dvr: { nombre: 'DVR', ill: 'dvr', corto: 'Graba en una base · analógico', desc: 'La mejor relación precio/calidad para casas y bodegas.' },
    nvr: { nombre: 'NVR', ill: 'nvr', corto: 'Graba en una base · IP', desc: 'Más resolución y detección de personas.' }
  };

  /* Modelo de cámara por defecto según sistema, resolución y lugar (domo adentro, tubo afuera) */
  function resoluciones(sistema, reglas) { return Object.keys(reglas.modelos[sistema]).map(Number); }
  function modeloPorDefecto(sistema, lugar, reglas, res, audio) {
    const tabla = reglas.modelos[sistema];
    const r = res && tabla[res] ? res : reglas.resolucionDefecto[sistema];
    // con audio: el modelo con micrófono de esa resolución, si existe (si no, el normal y un aviso)
    const conAudio = audio && reglas.modelosAudio && reglas.modelosAudio[sistema] && reglas.modelosAudio[sistema][r];
    const t = conAudio || tabla[r];
    return lugar === 'exterior' ? t.exterior : t.interior;
  }
  /* ¿Hay modelos con audio para este sistema y resolución? */
  const hayAudio = (sistema, reglas, res) => !!(reglas.modelosAudio && reglas.modelosAudio[sistema] && reglas.modelosAudio[sistema][res || reglas.resolucionDefecto[sistema]]);

  /* Categoría de cámara que corresponde a cada sistema */
  const CAT_CAMARA = { wifi: 'Cámara WiFi', dvr: 'Cámara analógica', nvr: 'Cámara IP' };

  /* Cuánto graban las cámaras y qué disco alcanza para N días.
     Un disco de 1 TB deja libre ~930 GB. El grabador graba encima lo más antiguo cuando se llena. */
  const USABLE = 930;
  function planGrabacion(cot, db, dias) {
    const R = db.ajustes.reglas;
    const item = cod => db.catalogo.find(i => i.cod === cod);
    const cams = (cot.camaras || []).filter(c => c);
    const porMP = {};
    const gbDia = cams.reduce((a, c) => {
      const mp = (item(c.modelo || modeloPorDefecto(cot.sistema, c.lugar, R, cot.resolucion, cot.audio)) || {}).mp || 2;
      porMP[mp] = (porMP[mp] || 0) + 1;
      return a + (R.grabacion.gbDiaMP[mp] || R.grabacion.gbDiaMP[2]);
    }, 0);
    const necesita = gbDia * dias / USABLE; // TB
    const discos = R.grabacion.discos.map(item).filter(Boolean);
    // el disco más chico que alcanza (1 TB, 2 TB, 3 TB…); si hay dos del mismo tamaño, el más barato
    const sirven = discos.filter(d => d.tb >= necesita).sort((a, b) => a.tb - b.tb || (a.costo ?? a.precio) - (b.costo ?? b.precio));
    const disco = sirven[0] || discos.slice().sort((a, b) => b.tb - a.tb)[0];
    const diasDisco = disco && gbDia ? Math.floor(disco.tb * USABLE / gbDia) : 0;
    const detalle = Object.keys(porMP).map(mp => plural(porMP[mp], 'cámara') + ' ' + mp + 'MP').join(' + ');
    return { gbDia, necesita, disco, diasDisco, alcanza: !!sirven[0], detalle, diasPorTB: gbDia ? Math.floor(USABLE / gbDia) : 0 };
  }

  /* Canales del grabador. DVR: 4, 8 o 16. NVR: 4 u 8 (con más de 8 cámaras se suma un switch PoE). */
  const OPC_CANALES = { dvr: [4, 8, 16], nvr: [4, 8] };
  function canalesNecesarios(sis, n) { const o = OPC_CANALES[sis] || [4]; return o.find(x => n <= x) || o[o.length - 1]; }
  function canalesGrabador(cot) {
    const sis = cot.sistema, n = (cot.camaras || []).filter(Boolean).length;
    const nec = canalesNecesarios(sis, n);
    const pedido = Number(cot.canales) || 0;
    return (OPC_CANALES[sis] || []).includes(pedido) && pedido > nec ? pedido : nec;
  }

  function precioVenta(item, ajustes) {
    if (!item) return 0;
    if (item.costo == null) return Number(item.precio) || 0; // técnico con cuenta: no ve el costo
    if (item.cat === 'Mano de obra' || item.cat === 'Extra') return item.costo;
    return r2(item.costo * (1 + ajustes.margenPct / 100));
  }

  function calcular(cot, db) {
    const aj = db.ajustes, R = aj.reglas;
    const item = cod => db.catalogo.find(i => i.cod === cod);
    const lineas = [], avisos = [], tramos = [];
    const add = (grupo, cod, cant, porque, extra) => {
      if (!cant || cant <= 0) return;
      const it = item(cod);
      if (!it) { avisos.push({ nivel: 'bad', texto: 'Falta el código ' + cod + ' en el catálogo.' }); return; }
      const ya = lineas.find(l => l.cod === cod && l.grupo === grupo && !(extra && extra.separado));
      const precio = precioVenta(it, aj);
      const sinCosto = it.cat === 'Mano de obra' || it.cat === 'Extra' || it.costo == null;
      if (ya && !(extra && extra.separado)) { ya.cant = r2(ya.cant + cant); ya.porque.push(porque); ya.subtotal = r2(ya.cant * ya.precio); ya.costoTot = sinCosto ? 0 : r2(ya.cant * it.costo); return; }
      lineas.push({ grupo, cod, desc: it.desc, ref: it.ref || '', und: it.und, cant: r2(cant), precio, subtotal: r2(cant * precio), costoTot: sinCosto ? 0 : r2(cant * it.costo), porque: [porque] });
    };

    const cams = (cot.camaras || []).filter(c => c);
    const n = cams.length;
    const sis = cot.sistema;

    if (n === 0) { extras(cot, aj, item, add, lineas); return totales(cot, aj, lineas, avisos, tramos); }

    // 1. Cámaras (cada una con su modelo)
    cams.forEach((c, i) => {
      const nom = c.nombre || 'Cámara ' + (i + 1);
      add('equipos', c.modelo || modeloPorDefecto(sis, c.lugar, R, cot.resolucion, cot.audio), 1, nom + (c.lugar === 'exterior' ? ' (exterior)' : ' (interior)'));
    });

    // el cliente pidió audio: avisar si alguna cámara quedó con un modelo sin micrófono
    if (cot.audio) cams.forEach((c, i) => {
      const it = item(c.modelo || modeloPorDefecto(sis, c.lugar, R, cot.resolucion, true));
      if (it && !it.audio) avisos.push({ nivel: 'warn', cam: i, texto: (c.nombre || 'Cámara ' + (i + 1)) + ': ' + it.desc + ' no graba audio. Elige un modelo «con audio» o baja la resolución.' });
    });

    if (sis === 'wifi') {
      const W = R.wifi;
      const mem = item(cot.memoria || W.memoria);
      const diasMem = mem && mem.gb ? Math.floor(mem.gb / W.gbDia) : 0;
      cams.forEach((c, i) => {
        const nom = c.nombre || 'Cámara ' + (i + 1);
        const m = Math.max(0, Number(c.metros) || 0);
        const compra = r2(Math.max(0, m - W.metrosIncluidos));
        tramos.push({ i, tipo: 'wifi', metros: m, incluidos: W.metrosIncluidos, compra });
        add('equipos', mem ? mem.cod : W.memoria, 1, nom + ': la grabación va en la memoria de la cámara' + (diasMem ? ' (≈ ' + diasMem + ' días grabando todo el día; luego graba encima)' : ''));
        if (compra > 0) add('materiales', W.cableMetro, compra, nom + ': ' + fmt(m) + ' m al tomacorriente − ' + fmt(W.metrosIncluidos) + ' m que trae la cámara = ' + fmt(compra) + ' m');
        if (W.caja === 'siempre' || (W.caja === 'si-compra' && compra > 0)) add('materiales', R.cajas[c.lugar] || W.cajaCod, 1, nom + ': para esconder el cable sobrante');
        add('materiales', 'ACC-03', 1, nom + ': para fijar la cámara');
        if (c.senal === 'no') avisos.push({ nivel: 'bad', cam: i, texto: nom + ': no llega la señal WiFi. La cámara fallará; agrega un repetidor o cambia la ubicación.' });
        else if (c.senal === 'debil') avisos.push({ nivel: 'warn', cam: i, texto: nom + ': la señal WiFi es débil. Puede cortarse la imagen.' });
        if (m > 15) avisos.push({ nivel: 'warn', cam: i, texto: nom + ': el tomacorriente está a ' + fmt(m) + ' m. Revisa si conviene instalar uno más cerca.' });
      });
      const sinSenal = cams.filter(c => c.senal === 'debil' || c.senal === 'no').length;
      if (sinSenal && W.repetidor) add('equipos', W.repetidorCod, 1, sinSenal === 1 ? '1 cámara con señal débil o sin señal' : sinSenal + ' cámaras con señal débil o sin señal');
      if (n > 3) avisos.push({ nivel: 'warn', texto: 'Con ' + n + ' cámaras conviene un DVR o NVR: la grabación queda en una base y no depende del WiFi.' });
      add('mano', R.mano.wifi, n, n === 1 ? '1 punto' : n + ' puntos');
    } else {
      const C = R.cableado;
      const lim = sis === 'nvr' ? C.limiteNVR : C.limiteDVR;
      let suma = 0, tirasTot = 0, tubosTot = 0;
      // canalización: canaleta, tubo PVC o mixto (canaleta adentro, tubo afuera)
      const canal = cot.canalizacion || C.canalizacion || 'canaleta';
      const tipoDe = c => canal === 'mixto' ? (c.lugar === 'exterior' ? 'tubo' : 'canaleta') : canal;
      const mTubo = C.metrosTubo || 3;
      cams.forEach((c, i) => {
        const nom = c.nombre || 'Cámara ' + (i + 1);
        const m = Math.max(0, Number(c.metros) || 0);
        suma += m;
        tramos.push({ i, tipo: sis, metros: m, limite: lim });
        if (m > lim) avisos.push({ nivel: 'bad', cam: i, texto: nom + ': ' + fmt(m) + ' m pasa el límite de ' + lim + ' m ' + (sis === 'nvr' ? 'del cable de red (PoE)' : 'con balun') + '. La imagen fallará; mueve la base o agrega un equipo intermedio.' });
        if (m <= 0) return;
        // cable: lo medido de la base a la cámara + holgura para curvas y amarres
        const cable = Math.ceil(m * (1 + C.holguraPct / 100));
        add('materiales', C.cableCod, cable, nom + ': ' + fmt(m) + ' m + ' + C.holguraPct + ' % de holgura = ' + cable + ' m');
        const mCan = m * C.canaletaPct / 100;
        if (tipoDe(c) === 'tubo') {
          // tubo PVC: cada tubo trae 3 m
          const tubos = Math.ceil(mCan / mTubo);
          tubosTot += tubos;
          add('materiales', C.tuboCod || 'TUB-01', tubos, nom + ': ' + fmt(mCan) + ' m ÷ ' + mTubo + ' m por tubo = ' + plural(tubos, 'tubo'));
        } else {
          // canaleta: cada tira trae 2 m
          const tiras = Math.ceil(mCan / 2);
          tirasTot += tiras;
          add('materiales', C.canaletaCod, tiras, nom + ': ' + fmt(mCan) + ' m ÷ 2 m por tira = ' + plural(tiras, 'tira'));
        }
      });
      if (tubosTot) {
        add('materiales', 'TUB-02', Math.ceil(tubosTot / 2), '1 curva cada 2 tubos (esquinas y subidas)');
        add('materiales', 'TUB-03', tubosTot * 2, '2 abrazaderas por tubo para fijarlo a la pared');
        add('materiales', 'ACC-03', Math.ceil(tubosTot / 2), '1 juego de tarugos cada 2 tubos para las abrazaderas');
      }
      suma = r2(suma);
      cams.forEach((c, i) => {
        const nom = c.nombre || 'Cámara ' + (i + 1);
        add('materiales', R.cajas[c.lugar], 1, nom + ': guarda el cable sobrante' + (sis === 'dvr' ? ', el balun y la conexión de energía' : ' y la conexión'));
      });

      // grabador por canales
      // canales: los que hacen falta, o más si el cliente quiere dejar espacio para crecer (cot.canales)
      const canales = canalesGrabador(cot);
      const necesarios = canalesNecesarios(sis, n);
      const libres = canales > necesarios ? ' · quedan ' + plural(canales - n, 'canal libre', 'canales libres') + ' para agregar cámaras después' : '';
      if (sis === 'dvr') {
        // un DVR "1080p Lite" solo graba cámaras de 2MP: si hay alguna de más resolución, va el DVR 5MP/8MP
        const mpMax = Math.max(...cams.map(c => (item(c.modelo || modeloPorDefecto(sis, c.lugar, R, cot.resolucion, cot.audio)) || {}).mp || 2));
        const alto = mpMax > 2 ? 'H' : '';
        add('equipos', (canales === 4 ? 'DVR-04' : canales === 8 ? 'DVR-08' : 'DVR-16') + alto, 1, plural(n, 'cámara') + ' → grabador de ' + canales + ' canales' + (alto ? ' que acepta cámaras de ' + mpMax + 'MP' : ' para cámaras de 2MP') + libres);
        if (n > 16) avisos.push({ nivel: 'bad', texto: 'Más de 16 cámaras: necesitas un segundo grabador. Cotízalo aparte.' });
        add('materiales', 'CON-03', n, '1 par por cámara (convierte el cable de red para video analógico)');
        add('materiales', 'CON-04', n, '1 par por cámara para la energía');
        add('equipos', 'ENE-02', Math.ceil(n / 4), '1 fuente con pulpo cada 4 cámaras');
      } else {
        if (canales === 4) add('equipos', 'NVR-04P', 1, plural(n, 'cámara') + ' → NVR de 4 canales con PoE (energía por el mismo cable)');
        else { add('equipos', 'NVR-08P', 1, plural(n, 'cámara') + ' → NVR de 8 canales con PoE' + libres); if (n > 8) add('equipos', 'SW-08P', 1, 'Más de 8 cámaras: switch PoE para las que faltan'); }
        if (n > 16) avisos.push({ nivel: 'bad', texto: 'Más de 16 cámaras: necesitas un segundo grabador. Cotízalo aparte.' });
        add('materiales', 'CON-01', n * 2, '2 conectores por cámara (uno en cada punta del cable)');
        add('materiales', 'CON-02', n * 2, '1 capuchón por conector');
      }

      // disco: el más barato que alcance para los días pedidos
      const dias = Number(cot.diasGrabacion) || R.grabacion.diasDefecto;
      const g = planGrabacion(cot, db, dias);
      if (g.disco) add('equipos', g.disco.cod, 1, g.detalle + ' graban ≈ ' + fmt(g.gbDia) + ' GB al día. Para ' + textoDias(dias) + ' se necesitan ≈ ' + fmt(r2(g.necesita)) + ' TB → disco de ' + g.disco.tb + ' TB, que alcanza para ≈ ' + textoDias(g.diasDisco) + ' (luego graba encima de lo más antiguo)');
      if (g.disco && !g.alcanza) avisos.push({ nivel: 'warn', texto: 'Ningún disco alcanza para ' + textoDias(dias) + ': el más grande (' + g.disco.tb + ' TB) llega a ≈ ' + textoDias(g.diasDisco) + '. Baja los días, la resolución o agrega un segundo disco.' });
      add('materiales', 'CAB-06', 1, 'Para conectar la base al televisor o monitor');

      add('materiales', 'CAN-07', Math.ceil(tirasTot / 2), '1 ángulo o tapa cada 2 tiras de canaleta');
      add('materiales', 'ACC-03', n, '1 juego por cámara para fijarla');
      add('materiales', 'ACC-03', Math.ceil(tirasTot / 2), '1 juego cada 2 tiras para fijar la canaleta');
      add('materiales', 'ACC-04', 1, 'Precintos y cinta para toda la instalación');

      add('mano', sis === 'nvr' ? R.mano.nvr : R.mano.dvr, n, plural(n, 'punto') + ' (incluye pasar el cable y la ' + (canal === 'tubo' ? 'tubería' : canal === 'mixto' ? 'canaleta o tubería' : 'canaleta') + ')');
      add('mano', R.mano.config, 1, 'Configurar la base y verla desde el celular');
    }

    const altos = cams.filter(c => c.altura).length;
    add('mano', R.mano.altura, altos, plural(altos, 'cámara') + ' a más de 4 m de altura');
    if (R.mano.cobrarMovilidad) add('mano', R.mano.movilidad, 1, 'Traslado de materiales');

    extras(cot, aj, item, add, lineas);
    return totales(cot, aj, lineas, avisos, tramos);
  }

  /* Extras: servicios adicionales que el técnico agrega a mano (tomacorriente, punto eléctrico…).
     Del catálogo: { cod, cant }. Otro trabajo con precio libre: { cod: 'OTRO', desc, precio, cant }. */
  function extras(cot, aj, item, add, lineas) {
    (cot.extras || []).forEach(x => {
      const cant = Number(x.cant) || 0;
      if (cant <= 0) return;
      if (x.cod === 'OTRO') {
        const precio = r2(Number(x.precio) || 0);
        if (!precio) return;
        lineas.push({ grupo: 'extras', cod: 'OTRO', desc: (x.desc || '').trim() || 'Trabajo adicional', ref: '', und: 'servicio', cant: r2(cant), precio, subtotal: r2(cant * precio), costoTot: 0, porque: ['Agregado a pedido del cliente'] });
        return;
      }
      add('extras', x.cod, cant, 'Agregado a pedido del cliente');
    });
  }

  function totales(cot, aj, lineas, avisos, tramos) {
    const descPct = Math.min(100, Math.max(0, Number(cot.descuentoPct) || 0));
    // el descuento se hace solo sobre la mano de obra, línea por línea: cada una guarda su precio de lista
    // (precioLista, subtotalLista) y queda con el precio ya descontado. Equipos y materiales no cambian.
    if (descPct) lineas.filter(l => l.grupo === 'mano').forEach(l => {
      l.precioLista = l.precio; l.subtotalLista = l.subtotal;
      l.precio = r2(l.precio * (1 - descPct / 100));
      l.subtotal = r2(l.cant * l.precio);
    });
    const sum = g => r2(lineas.filter(l => g.includes(l.grupo)).reduce((a, l) => a + l.subtotal, 0));
    const lista = g => r2(lineas.filter(l => g.includes(l.grupo)).reduce((a, l) => a + (l.subtotalLista != null ? l.subtotalLista : l.subtotal), 0));
    const equipos = sum(['equipos']), materiales = sum(['materiales']), mano = lista(['mano']), manoNeta = sum(['mano']), extra = sum(['extras']);
    const subtotal = r2(equipos + materiales + mano + extra); // antes del descuento
    const descuento = r2(mano - manoNeta);
    const total = r2(subtotal - descuento);
    const valorVenta = r2(total / (1 + IGV));
    const igv = r2(total - valorVenta);
    const costo = r2(lineas.reduce((a, l) => a + l.costoTot, 0));
    const ganancia = r2(total - costo);
    return { lineas, avisos, tramos, t: { equipos, materiales, mano, manoNeta, extras: extra, subtotal, descPct, descuento, total, valorVenta, igv, costo, ganancia } };
  }

  function textoDias(d) {
    if (d >= 60 && d % 30 < 5) return Math.round(d / 30) + ' meses';
    if (d >= 28 && d < 35) return '1 mes';
    if (d === 14 || d === 15) return '2 semanas';
    return d + ' días';
  }
  function fmt(n) { return Number(n).toLocaleString('es-PE', { maximumFractionDigits: 1 }); }
  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : (varios || uno + 's')); }

  SC.motor = { hayAudio, OPC_CANALES, canalesNecesarios, canalesGrabador, calcular, planGrabacion, textoDias, precioVenta, modeloPorDefecto, resoluciones, SISTEMAS, CAT_CAMARA, IGV, r2, fmt };
})();
