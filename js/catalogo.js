/* Catálogo de precios. El técnico ve el precio de venta; la dueña edita el costo y ve el margen. */
(function () {
  const SC = (window.SC = window.SC || {});
  const { esc, soles } = SC.ui;
  const icon = SC.icon;
  let filtro = { cat: 'todas', q: '' };

  function render(el) {
    const db = SC.store.db;
    const dueno = SC.sesion.dueno;
    const cats = [...new Set(db.catalogo.map(i => i.cat))];
    el.innerHTML = '<div class="fila entre lista-h"><label class="buscar">' + icon('search') + '<input type="search" data-buscar placeholder="Buscar producto o código" value="' + esc(filtro.q) + '" aria-label="Buscar en el catálogo"><kbd>/</kbd></label>' +
      '<p class="muted">' + (dueno ? 'Precios con IGV. Venta = costo + ' + db.ajustes.margenPct + ' % de margen (la mano de obra va sin margen).' : 'Precios de venta con IGV.') + '</p></div>' +
      '<div class="chips" role="group" aria-label="Filtrar por categoría"><button type="button" class="chip' + (filtro.cat === 'todas' ? ' on' : '') + '" data-cat="todas" aria-pressed="' + (filtro.cat === 'todas') + '">Todo</button>' +
      cats.map(c => '<button type="button" class="chip' + (filtro.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (filtro.cat === c) + '">' + esc(c) + '</button>').join('') + '</div>' +
      '<p class="leyenda">' + icon('info') + '<span><span class="est">Estimado</span> = precio de referencia; confírmalo con tu proveedor.</span></p>' +
      '<div id="cat"></div>';

    const pintar = () => {
      const q = filtro.q.trim().toLowerCase();
      const ls = db.catalogo.filter(i => (filtro.cat === 'todas' || i.cat === filtro.cat) && (!q || (i.cod + ' ' + i.desc + ' ' + i.marca).toLowerCase().includes(q)));
      const box = el.querySelector('#cat');
      if (!ls.length) { box.innerHTML = SC.ui.vacio('search', 'No hay productos con "' + filtro.q + '"', 'Prueba con otra palabra o elige "Todo".'); return; }
      const porCat = {};
      ls.forEach(i => (porCat[i.cat] = porCat[i.cat] || []).push(i));
      box.innerHTML = Object.keys(porCat).map(c => '<section class="cat-g"><h2>' + SC.illus(SC.CAT_ILL[c] || 'caja', 32) + esc(c) + '</h2><ul class="items">' + porCat[c].map(i => item(i, dueno)).join('') + '</ul></section>').join('');
    };
    pintar();

    el.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { filtro.cat = b.dataset.cat; const n = el.cloneNode(false); el.replaceWith(n); render(n); } });
    el.querySelector('[data-buscar]').addEventListener('input', e => { filtro.q = e.target.value; pintar(); });
    if (dueno) el.addEventListener('change', e => {
      const inp = e.target.closest('[data-costo]');
      if (!inp) return;
      const it = SC.store.item(inp.dataset.costo);
      const v = Math.round(Number(inp.value) * 100) / 100;
      if (!(v > 0)) { SC.ui.toast('El costo debe ser mayor que 0. Se dejó el anterior.', 'error'); inp.value = it.costo; return; }
      if (v === it.costo) return;
      SC.store.log('Actualizó un precio', it.cod + ' · ' + soles(it.costo) + ' → ' + soles(v));
      it.costo = v; it.est = false;
      SC.store.save();
      const li = inp.closest('li'); li.outerHTML = item(it, true);
      SC.ui.toast(it.cod + ': nuevo costo ' + soles(v));
    });
  }

  function item(i, dueno) {
    const venta = SC.motor.precioVenta(i, SC.store.db.ajustes);
    return '<li class="it"><span class="it-t"><b>' + esc(i.desc) + '</b><span>' + esc(i.cod) + (i.ref ? ' · modelo ' + esc(i.ref) : '') + (i.marca ? ' · ' + esc(i.marca) : '') + ' · ' + esc(i.sis) + (i.est ? ' · <span class="est">Estimado</span>' : '') + '</span></span>' +
      (dueno ? '<label class="it-costo"><span>Costo</span><span class="pre-in"><i>S/</i><input type="number" inputmode="decimal" min="0" step="0.1" data-costo="' + esc(i.cod) + '" value="' + i.costo + '" aria-label="Costo de ' + esc(i.desc) + '"></span></label>' : '') +
      '<span class="it-p"><b class="num">' + soles(venta) + '</b><small>por ' + esc(i.und) + '</small></span></li>';
  }

  SC.vistas.catalogo = { titulo: 'Catálogo de precios', menu: 'Catálogo', corto: 'Precios', icono: 'box', render };
})();
