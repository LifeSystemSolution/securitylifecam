/* Modo con cuenta: Neon (Postgres) + Neon Auth + Data API.
   La página sigue siendo estática: el SDK se carga desde esm.sh y la seguridad la ponen
   los permisos (RLS) de la base de datos. El técnico no puede leer la tabla de costos. */
(function () {
  const SC = (window.SC = window.SC || {});
  const DB_URL = 'https://ep-aged-lab-b6z65a6w.c-2.sa-east-1.aws.neon.tech/neondb';
  const SDK = 'https://esm.sh/@neon/neon-js@0.10.2';

  let cliente = null, usuario = null, miembro = null, empresaId = null;
  let snap = { cots: {}, cat: {}, emp: '' };
  let cola = Promise.resolve(), timer = null;

  async function c() {
    if (cliente) return cliente;
    const m = await import(SDK);
    cliente = m.createClient(DB_URL);
    return cliente;
  }
  const msg = e => (e && (e.message || e.msg || e.details)) || String(e || 'Error desconocido');
  function traducir(e) {
    const t = msg(e);
    if (/invalid email or password|invalid_credentials|INVALID_EMAIL_OR_PASSWORD/i.test(t)) return 'Correo o contraseña incorrectos.';
    if (/already exists|USER_ALREADY_EXISTS/i.test(t)) return 'Ya existe una cuenta con ese correo. Inicia sesión.';
    if (/password.*(short|least)|PASSWORD_TOO_SHORT/i.test(t)) return 'La contraseña debe tener al menos 8 caracteres.';
    if (/Failed to fetch|NetworkError|network/i.test(t)) return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
    return t;
  }
  /* El permiso (JWT) dura ~15 minutos: antes de cada operación se pide la sesión,
     que lo renueva si venció. Si aun así falla por permiso, se renueva y se reintenta una vez. */
  async function fresco() {
    const cl = await c();
    try { await cl.auth.getSession(); } catch (e) { /* sin conexión: la operación dará el error */ }
    return cl;
  }
  const esPermiso = e => /jwt|token|expired|401|PGRST30/i.test(msg(e) + ' ' + (e && (e.code || e.status) || ''));
  async function q(fabrica) {
    let r = await fabrica(await fresco());
    if (r.error && esPermiso(r.error)) r = await fabrica(await fresco());
    if (r.error) throw r.error;
    return r.data;
  }

  /* ===== Sesión ===== */
  async function sesionActual() {
    const cl = await c();
    const r = await cl.auth.getSession();
    return r && r.data && r.data.user ? r.data.user : null;
  }
  async function entrar(correo, clave) {
    const cl = await c();
    const r = await cl.auth.signIn.email({ email: correo.trim(), password: clave });
    if (r.error) throw new Error(traducir(r.error));
    return r.data.user;
  }
  async function registrar(nombre, correo, clave) {
    const cl = await c();
    const r = await cl.auth.signUp.email({ email: correo.trim(), password: clave, name: nombre.trim() });
    if (r.error) throw new Error(traducir(r.error));
    return r.data.user;
  }
  async function salir() {
    try { const cl = await c(); await cl.auth.signOut(); } catch (e) { /* sin conexión: igual limpiamos */ }
    usuario = miembro = empresaId = null;
  }

  /* Empresa nueva: el primer usuario queda como dueño y se carga el catálogo y las reglas de ejemplo */
  async function crearEmpresa(nombreEmpresa, nombre) {
    const cl = await c();
    empresaId = await q(cl => cl.rpc('crear_empresa', { p_empresa: nombreEmpresa, p_nombre: nombre }));
    const base = SC.seed();
    await q(cl => cl.from('empresas').update({ ajustes: base.ajustes }).eq('id', empresaId));
    const filas = base.catalogo.map(i => filaCatalogo(i, base.ajustes));
    await q(cl => cl.from('catalogo').insert(filas));
    await q(cl => cl.from('costos').insert(base.catalogo.map(i => ({ empresa_id: empresaId, cod: i.cod, costo: i.costo }))));
    await q(cl => cl.from('historial').insert({ empresa_id: empresaId, usuario: nombre, accion: 'Creó la empresa', detalle: nombreEmpresa }));
  }
  async function unirse(codigo, nombre) {
    const cl = await c();
    empresaId = await q(cl => cl.rpc('unirse_empresa', { p_codigo: codigo, p_nombre: nombre }));
  }

  function filaCatalogo(i, ajustes) {
    const extra = {};
    ['mp', 'forma', 'uso', 'ref', 'tb', 'gb', 'oculto', 'audio'].forEach(k => { if (i[k] != null) extra[k] = i[k]; });
    return { empresa_id: empresaId, cod: i.cod, cat: i.cat, sis: i.sis || '', descr: i.desc, marca: i.marca || '', und: i.und, precio: SC.motor.precioVenta(i, ajustes), est: !!i.est, extra };
  }

  /* ===== Cargar todo lo de la empresa ===== */
  async function cargar() {
    const cl = await c();
    usuario = await sesionActual();
    if (!usuario) return { estado: 'sin-sesion' };
    let mie = await q(cl => cl.from('miembros').select('*').eq('user_id', usuario.id));
    // Justo después de iniciar sesión, la primera consulta puede llegar antes de que el permiso esté listo
    // y volver vacía. Se pregunta otra vez antes de concluir que el usuario no tiene empresa.
    for (const espera of [500, 1500]) {
      if (mie.length) break;
      await new Promise(r => setTimeout(r, espera));
      mie = await q(cl => cl.from('miembros').select('*').eq('user_id', usuario.id));
    }
    if (!mie.length) return { estado: 'sin-empresa', usuario };
    miembro = mie[0];
    empresaId = miembro.empresa_id;
    const dueno = miembro.rol === 'dueno';
    // De una en una: varias a la vez renovaban el permiso al mismo tiempo y alguna volvía vacía
    const emp = await q(cl => cl.from('empresas').select('*').eq('id', empresaId));
    if (!emp.length) throw new Error('No se pudo leer tu empresa. Recarga la página.');
    const miembros = await q(cl => cl.from('miembros').select('*'));
    let cat = await q(cl => cl.from('catalogo').select('*').eq('empresa_id', empresaId));
    for (const espera of [500, 1500]) {
      if (cat.length) break;
      await new Promise(r => setTimeout(r, espera));
      cat = await q(cl => cl.from('catalogo').select('*').eq('empresa_id', empresaId));
    }
    if (!cat.length) throw new Error('No llegó el catálogo de tu empresa. Revisa tu internet y pulsa Reintentar.');
    const costos = dueno ? await q(cl => cl.from('costos').select('*').eq('empresa_id', empresaId)) : [];
    const cots = await q(cl => cl.from('cotizaciones').select('*').eq('empresa_id', empresaId).order('creado', { ascending: false }).limit(1000));
    const hist = dueno ? await q(cl => cl.from('historial').select('*').eq('empresa_id', empresaId).order('t', { ascending: false }).limit(300)) : [];
    // el stock es un extra: si falla, la empresa igual carga
    const movs = await q(cl => cl.from('movimientos').select('*').eq('empresa_id', empresaId).order('t', { ascending: false }).limit(5000)).catch(e => { console.warn('Stock no disponible:', msg(e)); return []; });
    const e = emp[0];
    const costo = {};
    costos.forEach(x => { costo[x.cod] = Number(x.costo); });
    const ajustes = e.ajustes && e.ajustes.reglas ? e.ajustes : SC.ajustesBase();
    const db = {
      modo: 'nube',
      empresa: { nombre: e.nombre, ruc: e.ruc, telefono: e.telefono, direccion: e.direccion, correo: e.correo, logo: e.logo || '', codigo: e.codigo_invitacion },
      usuarios: miembros.map(m => ({ id: m.user_id, nombre: m.nombre, cargo: m.cargo, rol: m.rol })),
      catalogo: cat.map(r => Object.assign({ cod: r.cod, cat: r.cat, sis: r.sis, desc: r.descr, marca: r.marca, und: r.und, precio: Number(r.precio), est: r.est }, r.extra || {}, dueno && costo[r.cod] != null ? { costo: costo[r.cod] } : {})),
      ajustes,
      cotizaciones: cots.map(r => Object.assign({}, r.datos, { id: r.id, num: r.num, estado: r.estado, total: Number(r.total), tecnico: r.tecnico, creado: Date.parse(r.creado), actualizado: Date.parse(r.actualizado) })),
      historial: hist.map(h => ({ t: Date.parse(h.t), usuario: h.usuario, accion: h.accion, detalle: h.detalle, s: 1 })),
      movimientos: movs.map(m => ({ id: m.id, t: Date.parse(m.t), cod: m.cod, cant: Number(m.cant), motivo: m.motivo, cot: m.cot_id || '', usuario: m.usuario, s: 1 })),
      borrador: leerBorrador(),
      contador: 0
    };
    // la orden de las cotizaciones se pide al servidor; el contador local solo sirve de referencia
    db.contador = db.cotizaciones.reduce((a, x) => Math.max(a, parseInt(String(x.num).replace(/\D/g, ''), 10) || 0), 0);
    tomarFoto(db);
    return { estado: 'ok', db, miembro, usuario };
  }

  function leerBorrador() { try { return JSON.parse(localStorage.getItem('slc-borrador-' + usuario.id)); } catch (e) { return null; } }

  function tomarFoto(db) {
    snap = { cots: {}, cat: {}, emp: '' };
    db.cotizaciones.forEach(x => { snap.cots[x.id] = JSON.stringify(x); });
    db.catalogo.forEach(i => { snap.cat[i.cod] = JSON.stringify([i.costo, i.precio, i.est]); });
    snap.emp = JSON.stringify([db.empresa, db.ajustes]);
  }

  /* ===== Guardar: se detecta qué cambió y solo eso se envía ===== */
  function programar() {
    if (!usuario) return;
    try { localStorage.setItem('slc-borrador-' + usuario.id, JSON.stringify(SC.store.db.borrador)); } catch (e) { /* sin espacio */ }
    clearTimeout(timer);
    timer = setTimeout(() => { cola = cola.then(sincronizar).catch(err => { indicador('error'); SC.ui.toast('No se pudo guardar en la nube: ' + traducir(err) + ' Se reintentará con el próximo cambio.', 'error'); }); }, 400);
    indicador('guardando');
  }

  async function sincronizar() {
    const db = SC.store.db;
    if (!db || db.modo !== 'nube') return;
    const cl = await c();
    const dueno = miembro && miembro.rol === 'dueno';

    // 1. Cotizaciones nuevas o cambiadas
    const cambiadas = db.cotizaciones.filter(x => snap.cots[x.id] !== JSON.stringify(x));
    if (cambiadas.length) {
      const filas = cambiadas.map(x => {
        const datos = Object.assign({}, x);
        ['id', 'num', 'estado', 'total', 'tecnico', 'creado', 'actualizado'].forEach(k => delete datos[k]);
        return { id: x.id, empresa_id: empresaId, num: x.num, estado: x.estado, total: x.total, tecnico: x.tecnico || usuario.id, datos, creado: new Date(x.creado).toISOString(), actualizado: new Date(x.actualizado || x.creado).toISOString() };
      });
      await q(cl => cl.from('cotizaciones').upsert(filas));
      cambiadas.forEach(x => { snap.cots[x.id] = JSON.stringify(x); });
    }

    if (dueno) {
      // 2. Empresa y reglas
      const emp = JSON.stringify([db.empresa, db.ajustes]);
      if (emp !== snap.emp) {
        const E = db.empresa;
        await q(cl => cl.from('empresas').update({ nombre: E.nombre, ruc: E.ruc, telefono: E.telefono, direccion: E.direccion, correo: E.correo || '', logo: E.logo || '', ajustes: db.ajustes }).eq('id', empresaId));
        snap.emp = emp;
      }
      // 3. Costos y precios de venta (el precio depende del costo y del margen)
      const cat = [], cos = [];
      db.catalogo.forEach(i => {
        i.precio = SC.motor.precioVenta(i, db.ajustes);
        const f = JSON.stringify([i.costo, i.precio, i.est]);
        if (snap.cat[i.cod] !== f) { cat.push(filaCatalogo(i, db.ajustes)); if (i.costo != null) cos.push({ empresa_id: empresaId, cod: i.cod, costo: i.costo }); }
      });
      if (cos.length) await q(cl => cl.from('costos').upsert(cos));
      if (cat.length) await q(cl => cl.from('catalogo').upsert(cat));
      db.catalogo.forEach(i => { snap.cat[i.cod] = JSON.stringify([i.costo, i.precio, i.est]); });
    }

    // 4. Movimientos de materiales nuevos (compras y lo usado en cada instalación) y los que el dueño borró
    const movNuevos = (db.movimientos || []).filter(m => !m.s);
    if (movNuevos.length) {
      await q(cl => cl.from('movimientos').insert(movNuevos.map(m => ({ id: m.id, empresa_id: empresaId, t: new Date(m.t).toISOString(), cod: m.cod, cant: m.cant, motivo: m.motivo || '', cot_id: m.cot || null, usuario: m.usuario || '' }))));
      movNuevos.forEach(m => { m.s = 1; });
    }
    const borrar = db.movBorrados || [];
    if (borrar.length && dueno) { await q(cl => cl.from('movimientos').delete().in('id', borrar)); db.movBorrados = []; }

    // 5. Historial nuevo
    const nuevos = db.historial.filter(h => !h.s);
    if (nuevos.length) {
      await q(cl => cl.from('historial').insert(nuevos.slice().reverse().map(h => ({ empresa_id: empresaId, t: new Date(h.t).toISOString(), usuario: h.usuario, accion: h.accion, detalle: h.detalle || '' }))));
      nuevos.forEach(h => { h.s = 1; });
    }
    indicador('ok');
  }

  /* Número de cotización desde el servidor (evita repetidos entre técnicos) */
  async function siguienteNum() {
    const cl = await c();
    return q(cl => cl.rpc('siguiente_num'));
  }

  async function quitarMiembro(id) {
    const cl = await c();
    await q(cl => cl.from('miembros').delete().eq('user_id', id));
  }

  function indicador(estado) {
    const el = document.getElementById('nube-estado');
    if (!el) return;
    el.dataset.estado = estado;
    el.textContent = estado === 'guardando' ? 'Guardando…' : estado === 'error' ? 'Sin guardar' : 'Guardado en la nube';
  }

  SC.nube = { entrar, registrar, salir, crearEmpresa, unirse, cargar, programar, siguienteNum, quitarMiembro, sesionActual, traducir, get usuario() { return usuario; }, get miembro() { return miembro; } };
})();
