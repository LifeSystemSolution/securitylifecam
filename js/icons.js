/* Íconos de interfaz (trazo 1.75) e ilustraciones de equipos dibujadas a mano (trazo 2, acento rojo) */
(function () {
  const SC = (window.SC = window.SC || {});

  const ui = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    box: '<path d="m3 7.5 9-4.5 9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="11" width="3" height="6"/><rect x="12" y="7" width="3" height="10"/><rect x="17" y="13" width="3" height="4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    swap: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="1.5"/><path d="M7 14h10v7H7z"/>',
    send: '<path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4z"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5v.5"/>',
    wifiOff: '<path d="M3 3l18 18"/><path d="M9 16a5 5 0 0 1 6 0M5.5 12.5a10 10 0 0 1 4-2.2M2 9a15 15 0 0 1 5-3M14 7.5a15 15 0 0 1 8 1.5"/><path d="M12 19.5v.5"/>',
    plug: '<path d="M9 2v5M15 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>',
    ruler: '<path d="M3 15 15 3l6 6L9 21z"/><path d="m7 11 2 2M10 8l2 2M13 5l2 2M6 14l1 1"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    sun2: '<circle cx="12" cy="12" r="4"/>',
    home2: '<path d="M3 21h18M5 21V9l7-5 7 5v12"/>',
    tree: '<path d="M12 22v-6"/><path d="M12 3 6 12h3l-4 5h14l-4-5h3z"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.2-1.8-1-1 .8a4 4 0 0 1-2.5-2.5l.8-1-1-1.8z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'
  };

  function icon(n, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ui[n] || ui.info) + '</svg>';
  }

  /* Ilustraciones 64×64: trazo de tinta + un acento de marca (clase .ac) */
  const ill = {
    wifi: '<rect x="18" y="14" width="28" height="30" rx="9"/><circle cx="32" cy="29" r="8"/><circle class="ac-f" cx="32" cy="29" r="3"/><path d="M24 44v4h16v-4"/><path d="M20 52h24"/><path class="ac" d="M46 10a8 8 0 0 1 5 5M47 5a14 14 0 0 1 9 9"/>',
    domo: '<path d="M12 22h40"/><path d="M16 22a16 16 0 0 0 32 0"/><circle cx="32" cy="30" r="6"/><circle class="ac-f" cx="32" cy="30" r="2.2"/><path d="M22 16h20v6H22z"/>',
    bala: '<path d="M10 20h34l8 6v8l-8 6H10z"/><circle cx="46" cy="30" r="3.5"/><circle class="ac-f" cx="46" cy="30" r="1.4"/><path d="M22 40v8M14 48h16"/><path class="ac" d="M16 26h14"/>',
    dvr: '<rect x="6" y="20" width="52" height="20" rx="3"/><path d="M12 46h4M48 46h4"/><circle class="ac-f" cx="14" cy="30" r="2"/><path d="M22 30h10M38 27v6M43 27v6M48 27v6"/>',
    nvr: '<rect x="6" y="20" width="52" height="20" rx="3"/><path d="M12 46h4M48 46h4"/><circle class="ac-f" cx="14" cy="30" r="2"/><path d="M22 26h20v8H22z"/><path d="M26 34v-4M30 34v-4M34 34v-4M38 34v-4" class="ac"/>',
    disco: '<rect x="14" y="8" width="36" height="48" rx="4"/><circle cx="32" cy="28" r="11"/><circle class="ac-f" cx="32" cy="28" r="2.5"/><path d="M38 46l6-6"/><circle cx="20" cy="50" r="1"/>',
    cable: '<circle cx="28" cy="32" r="18"/><circle cx="28" cy="32" r="7"/><path class="ac" d="M46 32c6 0 10 4 10 10s-4 8-8 8"/><path d="M18 20a14 14 0 0 1 8-3"/>',
    caja: '<rect x="12" y="16" width="40" height="32" rx="4"/><path d="M12 26h40"/><path class="ac" d="M24 36h16"/><path d="M8 32h4M52 32h4"/>',
    canaleta: '<path d="M6 26h52v12H6z"/><path d="M6 30h52"/><path class="ac" d="M18 34h28"/><path d="M14 26v12M50 26v12"/>',
    fuente: '<rect x="14" y="16" width="26" height="30" rx="4"/><path d="M20 8v8M34 8v8"/><path class="ac" d="M40 38h8c4 0 6 3 6 6v8"/><path d="M23 28l4-6v5h4l-4 7v-5z"/>',
    conector: '<path d="M22 10h20v20l-4 6H26l-4-6z"/><path d="M27 10v8M32 10v8M37 10v8"/><path class="ac" d="M32 36v18"/>',
    repetidor: '<rect x="16" y="30" width="32" height="20" rx="5"/><path d="M24 30v-8M40 30v-8"/><path class="ac" d="M22 14a14 14 0 0 1 20 0M27 19a7 7 0 0 1 10 0"/><circle class="ac-f" cx="32" cy="40" r="2"/>',
    sd: '<path d="M18 8h20l8 8v40H18z"/><path d="M24 8v8M29 8v8M34 8v8"/><path class="ac" d="M24 40h16"/>',
    mano: '<path d="M14 50 36 28"/><path d="M36 28a9 9 0 1 0 6-14l-5 5 2 4 4 2 5-5a9 9 0 0 1-12 8"/><path class="ac" d="M10 54l4-4"/>',
    soporte: '<path d="M10 12v40"/><path d="M10 24h14l8 8"/><path d="M28 30l14-8 8 12-14 8z"/><circle class="ac-f" cx="46" cy="30" r="2"/>',
    monitor: '<rect x="8" y="12" width="48" height="30" rx="3"/><path d="M26 50h12M32 42v8"/><path class="ac" d="M16 20h12v8H16zM32 20h16v8H32zM16 30h32"/>',
    switch: '<rect x="6" y="22" width="52" height="18" rx="3"/><path d="M12 28h6v6h-6zM22 28h6v6h-6zM32 28h6v6h-6z"/><path class="ac" d="M44 31h8"/>',
    tubo: '<path d="M8 26h48v12H8z"/><ellipse cx="56" cy="32" rx="3" ry="6"/><path class="ac" d="M20 26v12M36 26v12"/>'
  };

  function illus(n, size) {
    const s = size || 48;
    return '<svg class="ill" width="' + s + '" height="' + s + '" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ill[n] || ill.caja) + '</svg>';
  }

  /* Qué dibujo corresponde a cada categoría del catálogo */
  const CAT_ILL = {
    'Cámara WiFi': 'wifi', 'Cámara analógica': 'bala', 'Cámara IP': 'domo', 'Grabador': 'dvr', 'Almacenamiento': 'disco',
    'Cable': 'cable', 'Conector': 'conector', 'Energía': 'fuente', 'Accesorio': 'caja', 'Canalización': 'canaleta',
    'Red': 'switch', 'Mano de obra': 'mano', 'Extra': 'fuente'
  };

  SC.icon = icon;
  SC.illus = illus;
  SC.CAT_ILL = CAT_ILL;
})();
