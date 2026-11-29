/* Reportes: Hoy / 7 / 30 días. Cotizado, vendido, tasa de cierre y ganancia con la fórmula visible. */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, soles, plural } = SC.ui;
  const icon = SC.icon;
  let rango = 30;

  function render(el) {
    const db = SC.store.db;
    const enRango = c => rango === 0 ? SC.ui.esHoy(c.creado) : SC.ui.dias(c.creado) < rango;
    const cs = db.cotizaciones.filter(enRango);
    const acep = cs.filter(c => c.estado === 'aceptada');
    const perd = cs.filter(c => c.estado === 'perdida');
    const cerradas = acep.length + perd.length;
    const tasa = cerradas ? Math.round(acep.length / cerradas * 100) : 0;
    const sum = a => a.reduce((x, c) => x + c.total, 0);
    let costo = 0, vendido = 0;
    acep.forEach(c => { const t = SC.motor.calcular(c, db).t; costo += t.costo; vendido += t.total; });
    const ganancia = vendido - costo;
    const ticket = cs.length ? sum(cs) / cs.length : 0;
    const O = SC.operacion;
    const enRangoT = t => rango === 0 ? SC.ui.esHoy(t) : SC.ui.dias(t) < rango;
    const pagosR = [].concat(...db.cotizaciones.map(c => c.pagos || [])).filter(p => enRangoT(p.t));
    const cobrado = pagosR.reduce((a, p) => a + (Number(p.monto) || 0), 0);
    const porCobrar = O.porCobrar().reduce((a, c) => a + O.saldo(c), 0);
    const instR = db.cotizaciones.filter(c => O.estadoInst(c) === 'hecha' && enRangoT(c.instalacion.hecha));
    const porInstalar = db.cotizaciones.filter(c => ['programada', 'sin-programar'].includes(O.estadoInst(c))).length;

    const chips = [[0, 'Hoy'], [7, '7 días'], [30, '30 días']].map(r => '<button type="button" class="chip' + (rango === r[0] ? ' on' : '') + '" data-r="' + r[0] + '" aria-pressed="' + (rango === r[0]) + '">' + r[1] + '</button>').join('');

    // por día (últimos N días)
    const nd = rango === 0 ? 1 : rango;
    const dias = [];
    for (let i = nd - 1; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const del = db.cotizaciones.filter(c => new Date(c.creado).toDateString() === d.toDateString());
      dias.push({ l: rango === 30 ? String(d.getDate()) : ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()] + ' ' + d.getDate(), v: Math.round(sum(del)), fmt: del.length ? soles(sum(del), 0) : '' });
    }
    const porSis = ['dvr', 'nvr', 'wifi'].map(s => { const a = cs.filter(c => c.sistema === s); return { l: SC.motor.SISTEMAS[s].nombre + ' · ' + plural(a.length, 'cot.', 'cot.'), v: Math.round(sum(a)), fmt: soles(sum(a), 0) }; });
    const dist = {};
    cs.forEach(c => { const k = c.cliente.distrito || 'Sin distrito'; dist[k] = (dist[k] || 0) + c.total; });
    const porDist = Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => ({ l: e[0], v: Math.round(e[1]), fmt: soles(e[1], 0) }));
    const motivos = {};
    perd.forEach(c => { motivos[c.motivo || 'Sin motivo'] = (motivos[c.motivo || 'Sin motivo'] || 0) + 1; });
    const seguir = db.cotizaciones.filter(c => c.estado === 'enviada' && SC.ui.dias(c.creado) >= 3);

    el.innerHTML = '<div class="fila entre lista-h"><div class="chips" role="group" aria-label="Rango de fechas">' + chips + '</div>' +
      '<button type="button" class="btn btn-line" data-act="csv">' + icon('download') + 'Exportar a Excel</button></div>' +
      (cs.length === 0 ? SC.ui.vacio('chart', rango === 0 ? 'Hoy todavía no hay cotizaciones' : 'Sin cotizaciones en este rango', 'Cuando se guarde una cotización, aparece aquí.', '<a class="btn btn-line" href="#/cotizar?sim=1">' + icon('bolt') + 'Simular visita</a>') :
        '<div class="kpis">' +
        kpi('Cotizado', soles(sum(cs), 0), plural(cs.length, 'cotización', 'cotizaciones') + ' · promedio ' + soles(ticket, 0)) +
        kpi('Vendido', soles(vendido, 0), plural(acep.length, 'aceptada')) +
        kpi('Tasa de cierre', tasa + ' %', plural(acep.length, 'aceptada') + ' de ' + plural(cerradas, 'cerrada')) +
        kpi('Ganancia estimada', soles(ganancia, 0), 'Vendido ' + soles(vendido, 0) + ' − costo ' + soles(costo, 0)) +
        '</div>' +
        '<div class="kpis">' +
        kpi('Cobrado', soles(cobrado, 0), plural(pagosR.length, 'pago') + ' recibidos en el rango') +
        kpi('Por cobrar', soles(porCobrar, 0), 'Saldo de todas las ventas aceptadas') +
        kpi('Instalaciones', instR.length, 'terminadas en el rango') +
        kpi('Por instalar', porInstalar, 'ventas aceptadas sin terminar') +
        '</div>' +
        (rango !== 0 ? '<section class="sec caja caja-p"><div class="sec-h"><h2>Cotizado por día</h2><p>Soles con IGV</p></div>' + SC.ui.barras(dias, { alto: 150 }) + '</section>' : '') +
        '<div class="grid2">' +
        '<section class="sec caja caja-p"><div class="sec-h"><h2>Por tipo de sistema</h2></div>' + SC.ui.barras(porSis, { horizontal: true }) + '</section>' +
        '<section class="sec caja caja-p"><div class="sec-h"><h2>Distritos con más cotizado</h2></div>' + SC.ui.barras(porDist, { horizontal: true }) + '</section>' +
        '</div>' +
        '<div class="grid2">' +
        '<section class="sec caja caja-p"><div class="sec-h"><h2>Por qué se pierden</h2><p>' + plural(perd.length, 'perdida') + '</p></div>' +
        (perd.length ? SC.ui.barras(Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(e => ({ l: e[0], v: e[1], fmt: String(e[1]) })), { horizontal: true }) : '<p class="muted">Ninguna perdida en este rango.</p>') + '</section>' +
        '<section class="sec caja caja-p"><div class="sec-h"><h2>Alertas</h2></div><ul class="avisos">' +
        (seguir.length ? '<li class="av av-warn">' + icon('clock') + '<span><b>' + plural(seguir.length, 'cotización enviada', 'cotizaciones enviadas') + '</b> sin respuesta hace 3 días o más (' + soles(sum(seguir), 0) + '). <a href="#/inicio">Ver a quién llamar</a></span></li>' : '') +
        (tasa && tasa < 40 ? '<li class="av av-warn">' + icon('info') + '<span>La tasa de cierre está en ' + tasa + ' %. Revisa los motivos de pérdida.</span></li>' : '') +
        (db.catalogo.some(i => i.est) ? '<li class="av av-info">' + icon('tag') + '<span>' + plural(db.catalogo.filter(i => i.est).length, 'precio estimado', 'precios estimados') + ' en el catálogo. <a href="#/catalogo">Confírmalos</a> con tu proveedor.</span></li>' : '') +
        '</ul></section></div>' +
        '<p class="formula">' + icon('info') + '<span><b>Cómo se calcula la ganancia:</b> suma del total de las cotizaciones aceptadas (con IGV) menos el costo de sus equipos y materiales. La mano de obra se cuenta completa como ganancia; no descuenta movilidad ni sueldos.</span></p>');

    el.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (b) { rango = Number(b.dataset.r); const n = el.cloneNode(false); el.replaceWith(n); render(n); return; }
      if (e.target.closest('[data-act="csv"]')) {
        const filas = [['Número', 'Fecha', 'Cliente', 'Celular', 'Distrito', 'Sistema', 'Cámaras', 'Estado', 'Total S/ (con IGV)', 'Costo S/', 'Ganancia S/', 'Pagado S/', 'Saldo S/', 'Instalada', 'Motivo']];
        cs.forEach(c => { const t = SC.motor.calcular(c, db).t; filas.push([c.num, new Date(c.creado).toLocaleDateString('es-PE'), c.cliente.nombre, c.cliente.telefono || '', c.cliente.distrito, SC.motor.SISTEMAS[c.sistema].nombre, c.camaras.length, SC.ui.ESTADOS[c.estado].txt, t.total.toFixed(2), t.costo.toFixed(2), t.ganancia.toFixed(2), O.pagado(c).toFixed(2), c.estado === 'aceptada' ? O.saldo(c).toFixed(2) : '', c.instalacion && c.instalacion.hecha ? new Date(c.instalacion.hecha).toLocaleDateString('es-PE') : '', c.motivo || '']); });
        SC.ui.csv('cotizaciones-' + (rango === 0 ? 'hoy' : rango + '-dias') + '.csv', filas);
        SC.ui.toast('Se descargó el archivo para Excel');
      }
    });
  }
  const kpi = (l, v, s) => '<div class="kpi"><span>' + esc(l) + '</span><b class="num">' + esc(v) + '</b><small>' + esc(s) + '</small></div>';

  SC.vistas.reportes = { titulo: 'Reportes', menu: 'Reportes', icono: 'chart', render };
})();
