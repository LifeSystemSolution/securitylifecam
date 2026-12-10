/* Ajustes: empresa, margen, reglas del cálculo, términos, usuarios, historial y reinicio */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, plural } = SC.ui;
  const icon = SC.icon;

  const get = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
  const set = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

  function render(el) {
    const nube = SC.store.nube;
    const db = SC.store.db;
    const R = db.ajustes.reglas;
    const n = (label, path, ayuda, extra) => '<label class="campo"><span>' + label + '</span><span class="u-in"><input type="number" inputmode="decimal" data-p="' + path + '" value="' + esc(get(db, path)) + '"' + (extra || '') + '>' + '</span>' + (ayuda ? '<small>' + ayuda + '</small>' : '') + '</label>';
    const tx = (label, path) => '<label class="campo"><span>' + label + '</span><input data-p="' + path + '" data-t="txt" value="' + esc(get(db, path)) + '"></label>';
    const sel = (label, path, ops, ayuda) => '<label class="campo"><span>' + label + '</span><select data-p="' + path + '" data-t="txt">' + ops.map(o => '<option value="' + esc(o[0]) + '"' + (String(get(db, path)) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' + (ayuda ? '<small>' + ayuda + '</small>' : '') + '</label>';
    const chk = (label, path) => '<label class="check"><input type="checkbox" data-p="' + path + '" data-t="bool"' + (get(db, path) ? ' checked' : '') + '><span>' + label + '</span></label>';
    const sec = (t, d, body) => '<section class="aj-sec"><div><h2>' + t + '</h2><p>' + d + '</p></div><div class="aj-c">' + body + '</div></section>';
    const terminos = k => '<label class="campo"><span>' + { wifi: 'Sistema WiFi', dvr: 'Sistema DVR', nvr: 'Sistema NVR', garantia: 'Garantía (equipos e instalación)', mantenimiento: 'Mantenimiento', generales: 'Condiciones para todas' }[k] + ' <small>(una condición por línea)</small></span><textarea data-term="' + k + '" rows="4">' + esc((db.ajustes.terminos[k] || []).join('\n')) + '</textarea></label>';
    const items = cat => db.catalogo.filter(i => !cat || cat.includes(i.cat)).map(i => [i.cod, i.cod + ' · ' + i.desc]);

    el.innerHTML =
      '<p class="aviso-regla">' + icon('info') + '<span>Estas reglas son provisionales: las iremos definiendo juntos. Cada cambio se aplica al instante en las cotizaciones nuevas y queda en el historial.</span></p>' +
      sec('Tu empresa', 'Sale en la cabecera de cada cotización y de la constancia de instalación.', '<div class="campos">' + tx('Nombre', 'empresa.nombre') + tx('RUC', 'empresa.ruc') + tx('Teléfono o WhatsApp', 'empresa.telefono') + tx('Dirección', 'empresa.direccion') + tx('Correo', 'empresa.correo') + '</div>' +
        '<div class="logo-emp"><div class="logo-prev">' + (db.empresa.logo ? '<img src="' + esc(db.empresa.logo) + '" alt="Logo actual">' : SC.logo()) + '</div><div><b>Logo</b><span>PNG o JPG. Se ajusta solo; mejor si tiene fondo blanco o transparente.</span>' +
        '<div class="fila"><label class="btn btn-line btn-sm">' + icon('download') + 'Subir logo<input type="file" accept="image/*" data-logo hidden></label>' + (db.empresa.logo ? '<button type="button" class="btn btn-ghost btn-sm" data-act="sin-logo">Quitar logo</button>' : '') + '</div></div></div>') +
      sec('Precios', 'El precio de venta de equipos y materiales es el costo más el margen. La mano de obra va sin margen.', '<div class="campos">' + n('Margen sobre equipos y materiales (%)', 'ajustes.margenPct', '', ' min="0" max="200"') + n('Validez de la cotización (días)', 'ajustes.validezDias', '', ' min="1" max="90"') + '</div>') +
      sec('Reglas WiFi', 'Cada cámara WiFi necesita un tomacorriente cerca y buena señal.', '<div class="campos">' +
        n('Metros que trae la cámara', 'ajustes.reglas.wifi.metrosIncluidos', 'Si el tomacorriente está más lejos, se compra la diferencia por metro.', ' min="0" step="0.5"') +
        sel('Cable que se compra por metro', 'ajustes.reglas.wifi.cableMetro', items(['Cable'])) +
        sel('Caja para esconder cable', 'ajustes.reglas.wifi.caja', [['siempre', 'Una por cada cámara'], ['si-compra', 'Solo si se compra cable'], ['nunca', 'No poner caja']]) +
        sel('Memoria por defecto', 'ajustes.reglas.wifi.memoria', items(['Almacenamiento']).filter(o => o[0].startsWith('SD'))) +
        n('GB que graba una cámara WiFi al día', 'ajustes.reglas.wifi.gbDia', 'Sirve para estimar cuántos días alcanza la memoria.', ' min="1"') +
        '</div>' + chk('Agregar un repetidor si alguna cámara tiene señal débil o no le llega', 'ajustes.reglas.wifi.repetidor')) +
      sec('Reglas de cableado (DVR y NVR)', 'El cable sale de la base hacia cada cámara.', '<div class="campos">' +
        n('Holgura de cable (%)', 'ajustes.reglas.cableado.holguraPct', 'Para curvas, subidas y amarres.', ' min="0" max="50"') +
        n('Recorrido protegido (%)', 'ajustes.reglas.cableado.canaletaPct', 'Parte del recorrido con canaleta o tubo. 100 % = todo el recorrido. La canaleta trae 2 m por tira y el tubo 3 m.', ' min="0" max="100"') +
        n('Límite por tramo NVR (m)', 'ajustes.reglas.cableado.limiteNVR', 'El cable de red con PoE llega hasta 90 m.', ' min="10"') +
        n('Límite por tramo DVR (m)', 'ajustes.reglas.cableado.limiteDVR', 'Con balun pasivo, hasta unos 200 m.', ' min="10"') +
        sel('Cable (por metro)', 'ajustes.reglas.cableado.cableCod', db.catalogo.filter(i => i.cat === 'Cable' && i.und === 'm' && i.cod !== 'CAB-W1').map(i => [i.cod, i.cod + ' · ' + i.desc])) +
        sel('Protección del cable por defecto', 'ajustes.reglas.cableado.canalizacion', [['canaleta', 'Canaleta'], ['tubo', 'Tubo PVC'], ['mixto', 'Mixto: canaleta adentro, tubo afuera']], 'Se puede cambiar en cada cotización.') +
        sel('Canaleta', 'ajustes.reglas.cableado.canaletaCod', items(['Canalización']).filter(o => o[0].startsWith('CAN-0') && o[0] !== 'CAN-07')) +
        '</div>' + chk('Cobrar movilidad en cada cotización', 'ajustes.reglas.mano.cobrarMovilidad')) +
      sec('Grabación', 'Se elige el disco más barato que alcance para el tiempo pedido. Valores aproximados con compresión H.265 grabando las 24 horas.', '<div class="campos">' +
        n('GB al día · cámara 2MP', 'ajustes.reglas.grabacion.gbDiaMP.2', 'Grabando todo el día.', ' min="1"') +
        n('GB al día · cámara 4MP', 'ajustes.reglas.grabacion.gbDiaMP.4', '', ' min="1"') +
        n('GB al día · cámara 5MP', 'ajustes.reglas.grabacion.gbDiaMP.5', '', ' min="1"') +
        n('GB al día · cámara 8MP', 'ajustes.reglas.grabacion.gbDiaMP.8', '', ' min="1"') +
        sel('Tiempo de grabación por defecto', 'ajustes.reglas.grabacion.diasDefecto', [[15, '2 semanas'], [30, '1 mes'], [60, '2 meses'], [90, '3 meses']]) + '</div>') +
      sec('Términos y condiciones', 'Salen al final de la cotización según el sistema elegido.', '<div class="aj-term">' + ['wifi', 'dvr', 'nvr', 'garantia', 'mantenimiento', 'generales'].map(terminos).join('') + '</div>') +
      sec(nube ? 'Tu equipo' : 'Usuarios', nube ? 'Para sumar un técnico, pásale este código. Él entra a «Crear cuenta», elige «Soy técnico» y lo escribe.' : 'En la demo hay dos usuarios fijos.',
        (nube ? '<p class="codigo-inv">Código de tu empresa: <b class="num">' + esc(db.empresa.codigo) + '</b></p>' : '') +
        '<ul class="usuarios">' + db.usuarios.map(u => '<li>' + SC.ui.avatar(u.nombre) + '<div><b>' + esc(u.nombre) + (nube && u.id === SC.sesion.usuarioId ? ' (tú)' : '') + '</b><span>' + esc(u.cargo) + ' · ' + (u.rol === 'dueno' ? 've costos, ganancia, reportes y ajustes' : 'cotiza; no ve costos ni ganancia') + '</span></div>' +
        (nube && u.rol !== 'dueno' ? '<button type="button" class="btn btn-ghost btn-sm" data-quitar="' + esc(u.id) + '">Quitar</button>' : '') + '</li>').join('') + '</ul>') +
      sec('Historial de cambios', 'Quién cambió qué y cuándo.', db.historial.length ? '<ul class="linea">' + db.historial.slice(0, 25).map(h => '<li><time>' + SC.ui.cuando(h.t) + '</time><span><b>' + esc(SC.ui.nombreCorto(h.usuario)) + '</b> ' + esc(h.accion.toLowerCase()) + (h.detalle ? ' · ' + esc(h.detalle) : '') + '</span></li>').join('') + '</ul>' : '<p class="muted">Sin cambios todavía.</p>') +
      (nube ? '' : sec('Datos de ejemplo', 'Vuelve a los datos iniciales de la demo: 30 días de cotizaciones ficticias y hoy en 0.', '<button type="button" class="btn btn-line" data-act="reset">' + icon('swap') + 'Reiniciar datos de ejemplo</button>'));

    el.addEventListener('change', e => {
      const t = e.target;
      if (t.hasAttribute('data-logo')) {
        const f = t.files && t.files[0];
        if (!f) return;
        SC.ui.reducirImagen(f, 480, 160, 'image/png').then(url => {
          db.empresa.logo = url; SC.store.log('Cambió el logo de la empresa'); SC.store.save(); SC.ui.toast('Logo guardado'); SC.refrescar();
        }, () => SC.ui.toast('No se pudo leer esa imagen. Prueba con un PNG o JPG.', 'error'));
        return;
      }
      if (t.dataset.term) {
        db.ajustes.terminos[t.dataset.term] = t.value.split('\n').map(s => s.trim()).filter(Boolean);
        SC.store.log('Editó los términos', t.dataset.term.toUpperCase()); SC.store.save(); SC.ui.toast('Términos guardados'); return;
      }
      const p = t.dataset.p;
      if (!p) return;
      const antes = get(db, p);
      let v;
      if (t.dataset.t === 'bool') v = t.checked;
      else if (t.dataset.t === 'txt') v = typeof antes === 'number' ? Number(t.value) : t.value;
      else {
        v = Number(t.value);
        const min = t.min !== '' ? Number(t.min) : -Infinity, max = t.max !== '' ? Number(t.max) : Infinity;
        if (t.value === '' || isNaN(v) || v < min || v > max) { SC.ui.toast('Ese valor no es válido' + (isFinite(min) && isFinite(max) ? ': usa un número entre ' + min + ' y ' + max : '') + '. Se dejó el anterior.', 'error'); t.value = antes; return; }
      }
      if (v === antes) return;
      set(db, p, v);
      const lbl = (t.closest('label').querySelector('span') || {}).textContent || p;
      SC.store.log('Cambió una regla', lbl.replace(/\s+/g, ' ').trim() + ': ' + fmt(antes) + ' → ' + fmt(v));
      SC.store.save();
      SC.ui.toast('Guardado');
    });
    el.addEventListener('click', e => {
      if (e.target.closest('[data-act="sin-logo"]')) { db.empresa.logo = ''; SC.store.log('Quitó el logo de la empresa'); SC.store.save(); SC.refrescar(); return; }
      const q = e.target.closest('[data-quitar]');
      if (q) {
        const u = SC.store.usuario(q.dataset.quitar);
        SC.ui.modal('¿Quitar a ' + u.nombre + '?', '<p>Ya no podrá entrar a las cotizaciones de tu empresa. Sus cotizaciones se quedan.</p>', [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Quitar', 'btn-primary']]).then(r => {
          if (r.v !== 'ok') return;
          SC.nube.quitarMiembro(u.id).then(() => {
            db.usuarios = db.usuarios.filter(x => x.id !== u.id);
            SC.store.log('Quitó a un técnico', u.nombre); SC.store.save(); SC.ui.toast(u.nombre + ' ya no está en tu equipo'); SC.refrescar();
          }, ex => SC.ui.toast('No se pudo quitar: ' + SC.nube.traducir(ex), 'error'));
        });
        return;
      }
      if (!e.target.closest('[data-act="reset"]')) return;
      SC.ui.modal('¿Reiniciar los datos de ejemplo?', '<p>Se borran las cotizaciones, precios y reglas que cambiaste en este navegador.</p>', [['cancelar', 'Cancelar', 'btn-line'], ['ok', 'Reiniciar', 'btn-primary']]).then(r => {
        if (r.v !== 'ok') return;
        SC.store.reset(); SC.ui.toast('Datos de ejemplo reiniciados'); SC.refrescar();
      });
    });
  }
  const fmt = v => v === true ? 'sí' : v === false ? 'no' : String(v);

  SC.vistas.ajustes = { titulo: 'Ajustes', menu: 'Ajustes', icono: 'settings', render };
  SC.plural = plural;
})();
