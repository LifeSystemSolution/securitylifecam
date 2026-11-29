/* Almacenamiento en localStorage con versión de esquema.
   Si cambia SCHEMA o es otro día, se regeneran los datos de ejemplo (hoy siempre empieza en 0). */
(function () {
  const SC = (window.SC = window.SC || {});
  const KEY = 'slc-datos';
  const SCHEMA = 11;

  function pad(n) { return String(n).padStart(2, '0'); }
  function diaISO(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  const store = {
    db: null,
    SCHEMA,
    diaISO,
    // modo nube: los datos vienen de la base y save() envía solo lo que cambió
    usarNube(db) { this.db = db; },
    get nube() { return !!(this.db && this.db.modo === 'nube'); },
    init() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
      if (!raw || raw.schema !== SCHEMA || raw.seedDay !== diaISO()) {
        raw = SC.seed();
        raw.schema = SCHEMA;
        raw.seedDay = diaISO();
        this.db = raw;
        this.save();
      } else {
        this.db = raw;
      }
      return this.db;
    },
    save() {
      if (this.nube) { SC.nube.programar(); return; }
      try { localStorage.setItem(KEY, JSON.stringify(this.db)); }
      catch (e) { if (SC.ui) SC.ui.toast('No se pudo guardar en este navegador. Libera espacio o usa otro navegador.', 'error'); }
    },
    reset() {
      localStorage.removeItem(KEY);
      return this.init();
    },
    nextNum() {
      this.db.contador = (this.db.contador || 0) + 1;
      return 'COT-' + String(this.db.contador).padStart(4, '0');
    },
    log(accion, detalle) {
      const u = SC.sesion ? SC.sesion.nombre : 'Sistema';
      this.db.historial.unshift({ t: Date.now(), usuario: u, accion, detalle: detalle || '' });
      if (this.db.historial.length > 300) this.db.historial.length = 300;
    },
    item(cod) { return this.db.catalogo.find(i => i.cod === cod); },
    cot(id) { return this.db.cotizaciones.find(c => c.id === id); },
    usuario(id) { return this.db.usuarios.find(u => u.id === id); }
  };

  SC.store = store;
})();
