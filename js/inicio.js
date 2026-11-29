/* Inicio de la dueña: hoy, lo que espera respuesta y el mes en curso */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, soles, plural } = SC.ui;
  const icon = SC.icon;

  function render(el) {
    const db = SC.store.db;
    const cs = db.cotizaciones;
    const hoy = cs.filter(c => SC.ui.esHoy(c.creado));
    const d30 = cs.filter(c => SC.ui.dias(c.creado) < 30);
    const acep = d30.filter(c => c.estado === 'aceptada');
    const cerradas = d30.filter(c => c.estado === 'aceptada' || c.estado === 'perdida');
    const tasa = cerradas.length ? Math.round(acep.length / cerradas.length * 100) : 0;
    const seguir = cs.filter(c => c.estado === 'enviada' && SC.ui.dias(c.creado) >= 3).sort((a, b) => b.total - a.total);
    const pend = cs.filter(c => c.estado === 'enviada');
    const ganancia = acep.reduce((a, c) => a + SC.motor.calcular(c, db).t.ganancia, 0);

    el.innerHTML =
      '<div class="hoy">' +
      '<div class="hoy-c">' + (hoy.length
        ? '<b class="num">' + plural(hoy.length, 'cotización', 'cotizaciones') + ' hoy</b><span>' + soles(hoy.reduce((a, c) => a + c.total, 0), 0) + ' cotizados</span>'
        : '<b>Hoy todavía no hay cotizaciones</b><span>Cuando el técnico guarde una, aparece aquí.</span>') + '</div>' +
      '<a class="btn btn-primary" href="#/cotizar?nueva=1">' + icon('plus') + 'Nueva cotización</a>' +
      '<a class="btn btn-line" href="#/cotizar?sim=1">' + icon('bolt') + 'Simular visita</a></div>' +

      '<div class="kpis">' +
      kpi('Por responder', pend.length, soles(pend.reduce((a, c) => a + c.total, 0), 0) + ' en juego') +
      kpi('Aceptadas · 30 días', acep.length, soles(acep.reduce((a, c) => a + c.total, 0), 0) + ' vendidos') +
      kpi('Tasa de cierre', tasa + ' %', plural(acep.length, 'aceptada') + ' de ' + plural(cerradas.length, 'cerrada')) +
      kpi('Ganancia estimada', soles(ganancia, 0), 'Total vendido − costo de equipos y materiales') +
      '</div>' +

      '<section class="sec"><div class="sec-h"><h2>Llamar hoy</h2><p>Enviadas hace 3 días o más sin respuesta, de mayor a menor monto</p></div>' +
      (seguir.length ? '<ul class="cots">' + seguir.slice(0, 6).map(SC.cotizaciones.fila).join('') + '</ul>' + (seguir.length > 6 ? '<a class="ver-mas" href="#/cotizaciones">Ver las ' + seguir.length + ' cotizaciones por responder ' + icon('arrowR') + '</a>' : '')
        : SC.ui.vacio('check', 'Todo al día', 'No hay cotizaciones esperando respuesta hace más de 3 días.')) + '</section>' +

      '<section class="sec"><div class="sec-h"><h2>Últimas cotizaciones</h2><a href="#/cotizaciones">Ver todas</a></div><ul class="cots">' + cs.slice(0, 5).map(SC.cotizaciones.fila).join('') + '</ul></section>';
  }
  const kpi = (l, v, s) => '<div class="kpi"><span>' + esc(l) + '</span><b class="num">' + esc(v) + '</b><small>' + esc(s) + '</small></div>';

  SC.vistas.inicio = { titulo: 'Inicio', menu: 'Inicio', icono: 'home', render };
})();
