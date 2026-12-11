/* Planes y módulos del demo (?plan=basico|control|completo|custom&mods=). Con cuenta real (correo y contraseña) se ve todo. */
(function () {
  const SC = (window.SC = window.SC || {});

  const MODULOS = {
    cotizar: { nombre: 'Cotizador en la visita', plan: 'basico', fijo: true, desc: 'Elige WiFi, DVR o NVR, escribe los metros de cada cámara y sale el total con materiales, mano de obra e IGV. Cada línea explica por qué está ahí.' },
    cotizaciones: { nombre: 'Cotización para el cliente', plan: 'basico', fijo: true, desc: 'Documento imprimible o en PDF con IGV, validez, puntos de cámara y términos. Se envía por WhatsApp y se marca como aceptada o perdida.' },
    catalogo: { nombre: 'Catálogo de precios', plan: 'basico', desc: 'Cámaras, grabadores, cable y accesorios con precios de referencia de Lima. La dueña edita los costos.' },
    instalaciones: { nombre: 'Agenda de instalaciones', plan: 'control', desc: 'Las cotizaciones aceptadas pasan a la agenda, con técnico, checklist y constancia de instalación.' },
    clientes: { nombre: 'Clientes', plan: 'control', desc: 'Cada cliente con sus cotizaciones, instalaciones y garantías.' },
    inicio: { nombre: 'Inicio de la dueña', plan: 'control', desc: 'Lo cotizado, lo aceptado, lo que espera respuesta y las instalaciones de la semana, en una pantalla.' },
    materiales: { nombre: 'Materiales y stock', plan: 'completo', desc: 'Qué hay en almacén, qué piden las instalaciones agendadas y qué falta comprar.' },
    reportes: { nombre: 'Reportes', plan: 'completo', desc: 'Tasa de cierre, ganancia estimada, distritos y motivos de pérdida. Exporta a Excel.' }
  };

  const BASICO = ['cotizar', 'cotizaciones', 'catalogo'];
  const CONTROL = BASICO.concat(['instalaciones', 'clientes', 'inicio']);
  const PLANES = {
    basico: { nombre: 'Básico', para: 'Técnico o negocio chico que quiere cotizar rápido y sin errores en la misma visita.', mods: BASICO },
    control: { nombre: 'Control', para: 'Negocio con técnicos que quiere ver qué se cotizó, qué se aceptó y cuándo se instala.', mods: CONTROL },
    completo: { nombre: 'Completo', para: 'Negocio que quiere controlar el almacén y saber cuánto gana y por qué pierde ventas.', mods: Object.keys(MODULOS) }
  };

  function planActual() {
    const q = new URLSearchParams(location.search);
    let clave = q.get('plan'), mods = q.get('mods');
    if (clave) {
      try { sessionStorage.setItem('slc-plan', clave); sessionStorage.setItem('slc-mods', mods || ''); } catch (e) { /* */ }
    } else {
      try { clave = sessionStorage.getItem('slc-plan'); mods = sessionStorage.getItem('slc-mods'); } catch (e) { clave = null; }
    }
    if (clave === 'custom') {
      const lista = String(mods || '').split(',').filter(m => MODULOS[m]);
      Object.keys(MODULOS).forEach(m => { if (MODULOS[m].fijo && !lista.includes(m)) lista.push(m); });
      return { clave: 'custom', nombre: 'A tu medida', mods: lista };
    }
    if (!PLANES[clave]) clave = 'completo';
    return Object.assign({ clave }, PLANES[clave]);
  }

  /* Qué módulo necesita cada pantalla (ajustes y el documento van con su módulo base) */
  const VISTA_MOD = { cotizar: 'cotizar', cotizaciones: 'cotizaciones', doc: 'cotizaciones', catalogo: 'catalogo', instalaciones: 'instalaciones', clientes: 'clientes', inicio: 'inicio', materiales: 'materiales', reportes: 'reportes' };
  const planDe = mod => (MODULOS[mod] ? PLANES[MODULOS[mod].plan] : null);
  SC.planes = { MODULOS, PLANES, VISTA_MOD, planActual, planDe, WHATSAPP: '51957111471' };
})();
