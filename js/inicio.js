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
    const O = SC.operacion;
    // a quien se le escribió hace menos de 2 días no vuelve a salir para llamar
    const seguir = cs.filter(c => c.estado === 'enviada' && SC.ui.dias(c.creado) >= 3 && !(c.seguimiento && SC.ui.dias(c.seguimiento) < 2)).sort((a, b) => b.total - a.total);
    const pend = cs.filter(c => c.estado === 'enviada');
    const ganancia = acep.reduce((a, c) => a + SC.motor.calcular(c, db).t.ganancia, 0);
    const cobrar = O.porCobrar().sort((a, b) => O.saldo(b) - O.saldo(a));
    const totalCobrar = cobrar.reduce((a, c) => a + O.saldo(c), 0);
    const proximas = cs.filter(c => O.estadoInst(c) === 'programada' && c.instalacion.fecha - Date.now() < 7 * O.DIA).sort((a, b) => a.instalacion.fecha - b.instalacion.fecha);
    const sinFecha = cs.filter(c => O.estadoInst(c) === 'sin-programar');
    const mants = O.mantPendientes(15).filter(c => !(c.mantAviso && SC.ui.dias(c.mantAviso) < 15));
    const conBoton = (c, botones) => '<li class="fila-op" data-cot="' + esc(c.id) + '">' + SC.cotizaciones.fila(c).replace(/^<li>|<\/li>$/g, '') + '<div class="fila-op-b">' + botones + '</div></li>';
    const btn = (op, ic, txt, cls) => '<button type="button" class="btn ' + (cls || 'btn-line') + ' btn-sm" data-op="' + op + '">' + icon(ic) + txt + '</button>';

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
      kpi('Por cobrar', soles(totalCobrar, 0), plural(cobrar.length, 'venta') + ' con saldo pendiente') +
      '</div>' +

      '<section class="sec"><div class="sec-h"><h2>Instalaciones de esta semana</h2><a href="#/instalaciones">Ver agenda' + (sinFecha.length ? ' · ' + plural(sinFecha.length, 'sin fecha', 'sin fecha') : '') + '</a></div>' +
      (proximas.length ? '<ul class="tjs">' + proximas.slice(0, 4).map(c => O.tarjeta(c)).join('') + '</ul>'
        : SC.ui.vacio('clock', 'Sin instalaciones esta semana', sinFecha.length ? 'Tienes ' + plural(sinFecha.length, 'venta') + ' sin fecha de instalación.' : 'Cuando programes una, aparece aquí.', sinFecha.length ? '<a class="btn btn-line" href="#/instalaciones">Programar</a>' : '')) + '</section>' +

      '<section class="sec"><div class="sec-h"><h2>Hacer seguimiento</h2><p>Enviadas hace 3 días o más sin respuesta, de mayor a menor monto</p></div>' +
      (seguir.length ? '<ul class="cots">' + seguir.slice(0, 6).map(c => conBoton(c, btn('seguir', 'whatsapp', 'Escribir'))).join('') + '</ul>' + (seguir.length > 6 ? '<a class="ver-mas" href="#/cotizaciones">Ver las ' + seguir.length + ' cotizaciones por responder ' + icon('arrowR') + '</a>' : '')
        : SC.ui.vacio('check', 'Todo al día', 'No hay cotizaciones esperando respuesta hace más de 3 días.')) + '</section>' +

      (cobrar.length ? '<section class="sec"><div class="sec-h"><h2>Por cobrar · ' + soles(totalCobrar, 0) + '</h2><p>Ventas con saldo pendiente</p></div><ul class="cots">' +
        cobrar.slice(0, 5).map(c => conBoton(c, '<span class="saldo num">Debe ' + soles(O.saldo(c)) + '</span>' + btn('pago', 'plus', 'Pago') + btn('cobrar', 'whatsapp', 'Recordar', 'btn-ghost'))).join('') + '</ul></section>' : '') +

      (mants.length ? '<section class="sec"><div class="sec-h"><h2>Mantenimientos por ofrecer</h2><p>Instalaciones de hace 6 meses: un servicio más y un cliente que vuelve</p></div><ul class="cots">' +
        mants.slice(0, 5).map(c => conBoton(c, '<span class="saldo num">' + (O.proxMant(c) < Date.now() ? 'Vencido' : SC.ui.fecha(O.proxMant(c))) + '</span>' + btn('mant-wsp', 'whatsapp', 'Ofrecer') + btn('mant', 'check', 'Hecho', 'btn-ghost'))).join('') + '</ul></section>' : '') +

      '<section class="sec"><div class="sec-h"><h2>Últimas cotizaciones</h2><a href="#/cotizaciones">Ver todas</a></div><ul class="cots">' + cs.slice(0, 5).map(c => SC.cotizaciones.fila(c)).join('') + '</ul></section>';
    O.enlazar(el);
  }
  const kpi = (l, v, s) => '<div class="kpi"><span>' + esc(l) + '</span><b class="num">' + esc(v) + '</b><small>' + esc(s) + '</small></div>';

  SC.vistas.inicio = { titulo: 'Inicio', menu: 'Inicio', icono: 'home', render };
})();
