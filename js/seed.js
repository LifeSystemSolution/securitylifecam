/* Datos de ejemplo: catálogo con precios de referencia de Lima (nov-2026), reglas, usuarios
   y 30 días de cotizaciones ficticias. Generador con semilla fija: mismos datos en cada carga, fechas desde hoy. */
(function () {
  const SC = (window.SC = window.SC || {});

  // [código, categoría, sistema, descripción, marca, unidad, costo con IGV, estimado?, extras]
  // extras: ref = código del fabricante, uso = interior | exterior | ambos, mp = megapíxeles, forma = domo (interior) | tubo (exterior) | turret | giratoria, tb = disco en TB, gb = memoria en GB, audio = tiene micrófono
  const CAT = [
    // Hikvision Turbo HD (analógicas, van con DVR). En analógico Hikvision trabaja 2MP, 5MP (3K) y 8MP (4K).
    ['CAM-A2D', 'Cámara analógica', 'DVR', 'Hikvision 2MP 1080p · Domo interior', 'Hikvision', 'und', 73, 0, { mp: 2, forma: 'domo', ref: 'DS-2CE56D0T-IRPF', uso: 'interior' }],
    ['CAM-A2T', 'Cámara analógica', 'DVR', 'Hikvision 2MP 1080p · Tubo exterior', 'Hikvision', 'und', 87.79, 0, { mp: 2, forma: 'tubo', ref: 'DS-2CE16D0T-IRPF', uso: 'exterior' }],
    ['CAM-A2A', 'Cámara analógica', 'DVR', 'Hikvision 2MP 1080p · Domo interior con audio', 'Hikvision', 'und', 83, 0, { mp: 2, forma: 'turret', ref: 'DS-2CE76D0T-LPFS', uso: 'interior', audio: true }],
    ['CAM-A2TA', 'Cámara analógica', 'DVR', 'Hikvision 2MP 1080p · Tubo exterior con audio', 'Hikvision', 'und', 98, 1, { mp: 2, forma: 'tubo', ref: 'DS-2CE16D0T-LPFS', uso: 'exterior', audio: true }],
    ['CAM-A5D', 'Cámara analógica', 'DVR', 'Hikvision 5MP 3K · Domo interior', 'Hikvision', 'und', 134.9, 0, { mp: 5, forma: 'domo', ref: 'DS-2CE56H1T-ITME', uso: 'interior' }],
    ['CAM-A5T', 'Cámara analógica', 'DVR', 'Hikvision 5MP 3K · Tubo exterior con audio', 'Hikvision', 'und', 187, 0, { mp: 5, forma: 'tubo', ref: 'DS-2CE10KF0T-LFS', uso: 'exterior', audio: true }],
    ['CAM-A5A', 'Cámara analógica', 'DVR', 'Hikvision 5MP 3K · Domo interior con audio', 'Hikvision', 'und', 125, 1, { mp: 5, forma: 'turret', ref: 'DS-2CE76K0T-LPFS', uso: 'interior', audio: true }],
    ['CAM-A8T', 'Cámara analógica', 'DVR', 'Hikvision 8MP 4K · Domo exterior', 'Hikvision', 'und', 189, 0, { mp: 8, forma: 'turret', ref: 'DS-2CE76U0T-LPF', uso: 'exterior' }],
    ['DVR-04', 'Grabador', 'DVR', 'DVR Hikvision 4 canales · para cámaras 2MP 1080p', 'Hikvision', 'und', 170, 0, { ref: 'DS-7204HGHI-M1' }],
    ['DVR-08', 'Grabador', 'DVR', 'DVR Hikvision 8 canales · para cámaras 2MP 1080p', 'Hikvision', 'und', 216, 0, { ref: 'DS-7208HGHI-M1' }],
    ['DVR-16', 'Grabador', 'DVR', 'DVR Hikvision 16 canales · para cámaras 2MP 1080p', 'Hikvision', 'und', 420, 1, { ref: 'DS-7216HGHI-M1' }],
    ['DVR-04H', 'Grabador', 'DVR', 'DVR Hikvision 4 canales · para cámaras hasta 8MP 4K', 'Hikvision', 'und', 320, 1, { ref: 'iDS-7204HUHI-M1/S' }],
    ['DVR-08H', 'Grabador', 'DVR', 'DVR Hikvision 8 canales · para cámaras hasta 8MP 4K', 'Hikvision', 'und', 480, 1, { ref: 'iDS-7208HUHI-M1/S' }],
    ['DVR-16H', 'Grabador', 'DVR', 'DVR Hikvision 16 canales · para cámaras hasta 8MP 4K', 'Hikvision', 'und', 890, 1, { ref: 'iDS-7216HUHI-M2/S' }],
    // Hikvision IP (van con NVR): 2MP, 4MP y 8MP
    ['CAM-I2D', 'Cámara IP', 'NVR', 'Hikvision IP 2MP 1080p · Domo interior con micrófono', 'Hikvision', 'und', 199.29, 0, { mp: 2, forma: 'domo', ref: 'DS-2CD1327G2H-LIU', uso: 'interior', audio: true }],
    ['CAM-I2T', 'Cámara IP', 'NVR', 'Hikvision IP 2MP 1080p · Tubo exterior con micrófono', 'Hikvision', 'und', 199, 0, { mp: 2, forma: 'tubo', ref: 'DS-2CD1027G2H-LIU', uso: 'exterior', audio: true }],
    ['CAM-I4D', 'Cámara IP', 'NVR', 'Hikvision IP 4MP 2K · Domo interior', 'Hikvision', 'und', 272.24, 0, { mp: 4, forma: 'domo', ref: 'DS-2CD1143G0E-I', uso: 'interior' }],
    ['CAM-I4T', 'Cámara IP', 'NVR', 'Hikvision IP 4MP 2K · Tubo exterior', 'Hikvision', 'und', 260.21, 0, { mp: 4, forma: 'tubo', ref: 'DS-2CD1043G0-I', uso: 'exterior' }],
    ['CAM-I4A', 'Cámara IP', 'NVR', 'Hikvision IP 4MP 2K · Tubo exterior con micrófono', 'Hikvision', 'und', 266.2, 0, { mp: 4, forma: 'tubo', ref: 'DS-2CD1043G2-LIU', uso: 'exterior', audio: true }],
    ['CAM-I4DA', 'Cámara IP', 'NVR', 'Hikvision IP 4MP 2K · Domo interior con micrófono', 'Hikvision', 'und', 285, 1, { mp: 4, forma: 'turret', ref: 'DS-2CD1343G2-LIU', uso: 'interior', audio: true }],
    ['CAM-I8T', 'Cámara IP', 'NVR', 'Hikvision IP 8MP 4K · Tubo exterior', 'Hikvision', 'und', 526.73, 0, { mp: 8, forma: 'tubo', ref: 'DS-2CD2183G2-I', uso: 'exterior' }],
    ['NVR-04P', 'Grabador', 'NVR', 'NVR Hikvision 4 canales con PoE · cámaras hasta 8MP', 'Hikvision', 'und', 295.46, 0, { ref: 'DS-7104NI-Q1/4P' }],
    ['NVR-08P', 'Grabador', 'NVR', 'NVR Hikvision 8 canales con PoE · cámaras hasta 8MP', 'Hikvision / HiLook', 'und', 520, 1, { ref: 'DS-7108NI-Q1/8P' }],
    ['SW-08P', 'Red', 'NVR', 'Switch PoE 8 puertos + 2 uplink', 'TP-Link', 'und', 230, 1],
    // WiFi: trabajamos con TP-Link Tapo (C220 adentro, C320WS afuera, C510W giratoria). oculto = no sale al cotizar
    ['WIFI-C220', 'Cámara WiFi', 'WiFi', 'Tapo C220 4MP 2K · Giratoria 360° interior', 'TP-Link Tapo', 'und', 135, 0, { mp: 4, forma: 'giratoria', ref: 'C220', uso: 'interior', audio: true }],
    ['WIFI-C320', 'Cámara WiFi', 'WiFi', 'Tapo C320WS 4MP 2K · Fija exterior', 'TP-Link Tapo', 'und', 185, 1, { mp: 4, forma: 'tubo', ref: 'C320WS', uso: 'exterior', audio: true }],
    ['WIFI-T510', 'Cámara WiFi', 'WiFi', 'Tapo C510W 2K · Giratoria 360° interior y exterior', 'TP-Link Tapo', 'und', 175, 0, { mp: 3, forma: 'giratoria', ref: 'C510W', uso: 'ambos', audio: true }],
    ['SD-064', 'Almacenamiento', 'WiFi', 'Memoria microSD 64 GB · videovigilancia', 'Kingston / Hiksemi', 'und', 40, 1, { gb: 64 }],
    ['SD-128', 'Almacenamiento', 'WiFi', 'Memoria microSD 128 GB · videovigilancia', 'Kingston / Hiksemi', 'und', 65, 1, { gb: 128 }],
    ['SD-256', 'Almacenamiento', 'WiFi', 'Memoria microSD 256 GB · videovigilancia', 'Kingston / Hiksemi', 'und', 120, 1, { gb: 256 }],
    ['HDD-1', 'Almacenamiento', 'DVR/NVR', 'Disco duro WD Purple 1 TB · videovigilancia', 'Western Digital', 'und', 267, 0, { tb: 1, ref: 'WD11PURZ' }],
    ['HDD-2', 'Almacenamiento', 'DVR/NVR', 'Disco duro WD Purple 2 TB · videovigilancia', 'Western Digital', 'und', 335, 0, { tb: 2, ref: 'WD23PURZ' }],
    ['HDD-3', 'Almacenamiento', 'DVR/NVR', 'Disco duro WD Purple 3 TB · videovigilancia', 'Western Digital', 'und', 410, 1, { tb: 3, ref: 'WD33PURZ' }],
    ['HDD-4','Almacenamiento', 'DVR/NVR', 'Disco duro WD Purple 4 TB · videovigilancia', 'Western Digital', 'und', 492, 0, { tb: 4, ref: 'WD43PURZ' }],
    ['HDD-6', 'Almacenamiento', 'DVR/NVR', 'Disco duro WD Purple 6 TB · videovigilancia', 'Western Digital', 'und', 850, 1, { tb: 6, ref: 'WD64PURZ' }],
    ['HDD-8', 'Almacenamiento', 'DVR/NVR', 'Disco duro WD Purple 8 TB · videovigilancia', 'Western Digital', 'und', 1150, 1, { tb: 8, ref: 'WD85PURZ' }],
    ['CAB-M', 'Cable', 'DVR/NVR', 'Cable UTP Cat6 por metro', 'Xtech', 'm', 0.7, 0, { ref: 'XTC-226' }],
    ['CAB-ME', 'Cable', 'DVR/NVR', 'Cable UTP Cat6 exterior doble chaqueta por metro', 'Dixon', 'm', 1.5, 1],
    ['CAB-01', 'Cable', 'DVR/NVR', 'Cable UTP Cat6 caja de 305 m', 'Xtech', 'caja', 206.5, 0, { ref: 'XTC-226' }],
    ['CAB-03', 'Cable', 'DVR/NVR', 'Cable UTP Cat6 exterior doble chaqueta 305 m', 'Dixon', 'caja', 450, 1],
    ['CAB-06', 'Cable', 'DVR/NVR', 'Cable HDMI 1.5 m (base a televisor)', 'Genérico', 'und', 15, 1],
    ['CAB-W1', 'Cable', 'WiFi', 'Cable mellizo 2×16 AWG para extender energía', 'Genérico', 'm', 1.5, 1],
    ['CON-01', 'Conector', 'NVR', 'Conector RJ45 Cat6', 'Satra', 'und', 0.35, 1],
    ['CON-02', 'Conector', 'NVR', 'Capuchón para conector RJ45', 'Genérico', 'und', 0.15, 1],
    ['CON-03', 'Conector', 'DVR', 'Video balun pasivo HD hasta 5MP', 'Hikvision / Dahua', 'par', 12, 1],
    ['CON-04', 'Conector', 'DVR', 'Conector DC macho + hembra', 'Genérico', 'par', 1.5, 1],
    ['ENE-02', 'Energía', 'DVR', 'Fuente 12V 5A + pulpo de 4 salidas', 'Genérico', 'und', 45, 1],
    ['ENE-04', 'Energía', 'DVR/NVR', 'UPS 1000 VA DS-UPS1000', 'Hikvision', 'und', 339, 0],
    ['ACC-01', 'Accesorio', 'Todos', 'Caja estanca de plástico para exterior (cable sobrante y conexiones)', 'Genérico', 'und', 8, 1],
    ['ACC-03', 'Accesorio', 'Todos', 'Tarugos y tornillos (juego de 4)', 'Genérico', 'juego', 1, 1],
    ['ACC-04', 'Accesorio', 'Todos', 'Precintos + cinta aislante', 'Genérico', 'kit', 8, 1],
    ['ACC-09', 'Accesorio', 'WiFi', 'Repetidor WiFi 2.4 GHz', 'TP-Link', 'und', 80, 1],
    ['ACC-10', 'Accesorio', 'Todos', 'Caja de plástico para interior (cable sobrante y conexiones)', 'Genérico', 'und', 6, 1],
    ['CAN-02', 'Canalización', 'Todos', 'Canaleta 20×12 mm sin adhesivo (tira 2 m)', 'Dexson', 'tira', 6.3, 0],
    ['CAN-03', 'Canalización', 'Todos', 'Canaleta 20×12 mm con adhesivo (tira 2 m)', 'Schneider', 'tira', 6.9, 0],
    ['CAN-07', 'Canalización', 'Todos', 'Accesorio de canaleta (ángulo, esquinero o tapa)', 'Dexson', 'und', 1.9, 0],
    ['TUB-01', 'Canalización', 'Todos', 'Tubo PVC SEL 3/4" (3 m)', 'Pavco', 'tubo', 4.5, 1],
    ['TUB-02', 'Canalización', 'Todos', 'Curva PVC SEL 3/4"', 'Pavco', 'und', 1.2, 1],
    ['TUB-03', 'Canalización', 'Todos', 'Abrazadera para tubo 3/4"', 'Genérico', 'und', 0.3, 1],
    ['MO-01', 'Mano de obra', 'DVR', 'Instalación por punto de cámara', '', 'punto', 85, 0],
    ['MO-02', 'Mano de obra', 'NVR', 'Instalación por punto de cámara IP', '', 'punto', 140, 0],
    ['MO-03', 'Mano de obra', 'WiFi', 'Instalación por punto de cámara WiFi', '', 'punto', 60, 0],
    ['MO-04', 'Mano de obra', 'DVR/NVR', 'Configuración de la base y acceso desde el celular', '', 'equipo', 120, 1],
    ['MO-07', 'Mano de obra', 'Todos', 'Adicional por trabajo en altura', '', 'punto', 50, 1],
    ['MO-08', 'Mano de obra', 'Todos', 'Visita técnica (se descuenta si acepta)', '', 'visita', 50, 1],
    ['MO-09', 'Mano de obra', 'Todos', 'Movilidad', '', 'servicio', 30, 1],
    ['MO-13', 'Mano de obra', 'Todos', 'Mantenimiento preventivo por cámara', '', 'cámara', 25, 1],
    // Extras: servicios adicionales que se agregan a mano en la cotización (el monto es lo que se cobra, incluye material)
    ['EXT-01', 'Extra', 'Todos', 'Tomacorriente adicional desde una línea existente', '', 'punto', 60, 1],
    ['EXT-02', 'Extra', 'Todos', 'Punto eléctrico nuevo desde el tablero', '', 'punto', 150, 1],
    ['EXT-03', 'Extra', 'Todos', 'Extensión de cable eléctrico con canaleta', '', 'm', 6, 1],
    ['EXT-04', 'Extra', 'Todos', 'Perforación de muro o losa para pasar cable', '', 'und', 15, 1],
    ['EXT-05', 'Extra', 'Todos', 'Brazo o soporte de pared para cámara (instalado)', '', 'und', 35, 1],
    ['EXT-06', 'Extra', 'Todos', 'Reubicación de una cámara existente', '', 'cámara', 50, 1],
    ['EXT-07', 'Extra', 'Todos', 'Configuración en un celular adicional', '', 'celular', 15, 1]
  ];

  const TERMINOS = {
    wifi: [
      'La grabación se guarda en la memoria de cada cámara. Si la cámara es robada, se malogra o se daña la memoria, la grabación se pierde junto con la cámara.',
      'Cada cámara necesita un tomacorriente cerca y buena señal WiFi. Si el internet o el WiFi del local fallan, la cámara deja de grabar y de verse en el celular.',
      'Si desea que la grabación quede guardada en un solo lugar seguro, le recomendamos un sistema con base (DVR o NVR).'
    ],
    dvr: [
      'La grabación se guarda en una sola base (DVR con disco duro). Si una cámara se daña o la roban, lo grabado hasta ese momento queda a salvo en la base.',
      'Recomendamos ubicar la base en un lugar seguro y escondido, cerca de un tomacorriente y del router de internet.',
      'Desde la base sale un cable a cada cámara. Los recorridos de más de 200 m necesitan equipos adicionales.'
    ],
    nvr: [
      'La grabación se guarda en una sola base (NVR con disco duro). Si una cámara se daña o la roban, lo grabado hasta ese momento queda a salvo en la base.',
      'Las cámaras IP reciben energía por el mismo cable de red (PoE). Cada recorrido puede tener hasta 90 m.',
      'Recomendamos ubicar la base en un lugar seguro y escondido, cerca de un tomacorriente y del router de internet.'
    ],
    garantia: [
      'Equipos (cámaras, grabador, disco, memorias): 12 meses de garantía del fabricante por defectos de fábrica. Se gestiona con nosotros.',
      'Instalación: 6 meses de garantía sobre cableado, conexiones, canaletas y configuración hechos por nosotros. Si algo de la instalación falla, lo revisamos sin costo.',
      'La garantía no cubre golpes, humedad dentro del equipo, descargas eléctricas, robo ni cambios hechos por terceros.'
    ],
    mantenimiento: [
      'Recomendamos un mantenimiento preventivo cada 6 meses: limpieza de lentes y cajas, revisión de cables y conectores, y prueba de la grabación y del acceso desde el celular.',
      'El mantenimiento se cotiza aparte (desde S/ 25 por cámara). El primero dentro de los 6 meses de garantía no tiene costo de mano de obra.'
    ],
    generales: [
      'Forma de pago: 50 % de adelanto y 50 % al terminar la instalación.',
      'Incluye configuración para ver las cámaras desde el celular y una capacitación de uso.',
      'No incluye trabajos de albañilería, picado de paredes ni puntos eléctricos nuevos.',
      'Precios en soles, con IGV incluido.'
    ]
  };

  function ajustesBase() {
    return {
      margenPct: 25,
      validezDias: 15,
      reglas: {
        // modelo por defecto según sistema y resolución: domo adentro, tubo afuera
        modelos: {
          wifi: { 3: { interior: 'WIFI-C220', exterior: 'WIFI-C320' } },
          dvr: { 2: { interior: 'CAM-A2D', exterior: 'CAM-A2T' }, 5: { interior: 'CAM-A5D', exterior: 'CAM-A5T' }, 8: { interior: 'CAM-A8T', exterior: 'CAM-A8T' } },
          nvr: { 2: { interior: 'CAM-I2D', exterior: 'CAM-I2T' }, 4: { interior: 'CAM-I4D', exterior: 'CAM-I4T' }, 8: { interior: 'CAM-I8T', exterior: 'CAM-I8T' } }
        },
        // con audio: el modelo con micrófono equivalente (en 8MP no hay: se usa el normal y la app avisa)
        modelosAudio: {
          dvr: { 2: { interior: 'CAM-A2A', exterior: 'CAM-A2TA' }, 5: { interior: 'CAM-A5A', exterior: 'CAM-A5T' } },
          nvr: { 2: { interior: 'CAM-I2D', exterior: 'CAM-I2T' }, 4: { interior: 'CAM-I4DA', exterior: 'CAM-I4A' } }
        },
        resolucionDefecto: { wifi: 3, dvr: 2, nvr: 2 },
        wifi: { metrosIncluidos: 2, cableMetro: 'CAB-W1', caja: 'siempre', cajaCod: 'ACC-10', memoria: 'SD-064', gbDia: 10, repetidor: true, repetidorCod: 'ACC-09' },
        // una caja por cámara: de plástico adentro, estanca afuera
        cajas: { interior: 'ACC-10', exterior: 'ACC-01' },
        // canalizacion por defecto: canaleta | tubo | mixto (canaleta adentro, tubo PVC afuera)
        cableado: { holguraPct: 10, cableCod: 'CAB-M', canaletaPct: 100, canaletaCod: 'CAN-02', canalizacion: 'canaleta', tuboCod: 'TUB-01', metrosTubo: 3, limiteNVR: 90, limiteDVR: 200 },
        // GB por día de una cámara grabando 24 h con compresión H.265 (aprox.)
        grabacion: { diasDefecto: 30, opcionesDias: [15, 30, 60, 90], gbDiaMP: { 2: 10, 4: 18, 5: 22, 8: 35 }, discos: ['HDD-1', 'HDD-2', 'HDD-3', 'HDD-4', 'HDD-6', 'HDD-8'] },
        mano: { wifi: 'MO-03', dvr: 'MO-01', nvr: 'MO-02', config: 'MO-04', altura: 'MO-07', movilidad: 'MO-09', cobrarMovilidad: true }
      },
      terminos: JSON.parse(JSON.stringify(TERMINOS))
    };
  }

  // Generador con semilla fija (mulberry32)
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const NOMBRES = ['Rosa', 'Carlos', 'María', 'Jorge', 'Lucía', 'Víctor', 'Elena', 'Miguel', 'Gladys', 'Raúl', 'Patricia', 'Wilmer', 'Yolanda', 'César', 'Milagros', 'Juan Carlos', 'Fiorella', 'Óscar', 'Nelly', 'Edwin', 'Karina', 'Percy', 'Silvia', 'Hugo'];
  const APELLIDOS = ['Quispe', 'Huamán', 'Mamani', 'Flores', 'Rojas', 'Chávez', 'Torres', 'Ramírez', 'Vargas', 'Castillo', 'Gutiérrez', 'Mendoza', 'Salazar', 'Ccori', 'Paredes', 'Espinoza', 'Ayala', 'Cárdenas', 'Villanueva', 'Condori', 'Palomino', 'Ticona'];
  const NEGOCIOS = ['Bodega', 'Minimarket', 'Ferretería', 'Botica', 'Taller', 'Librería', 'Restaurante', 'Pollería', 'Lavandería', 'Panadería'];
  const NEG_NOM = ['San Martín', 'El Sol', 'Santa Rosa', 'Los Andes', 'Mi Barrio', 'La Esquina', 'Don Lucho', 'El Progreso', 'Señor de Luren', 'Virgen de Chapi'];
  const DISTRITOS = ['San Juan de Lurigancho', 'Los Olivos', 'Comas', 'San Martín de Porres', 'Ate', 'Villa El Salvador', 'Surco', 'San Miguel', 'Chorrillos', 'Independencia', 'Puente Piedra', 'Jesús María', 'Breña', 'La Victoria', 'Carabayllo'];
  const CALLES = ['Av. Próceres', 'Jr. Las Begonias', 'Av. Universitaria', 'Calle Los Pinos', 'Av. Túpac Amaru', 'Jr. Huánuco', 'Av. Central', 'Pasaje Los Jazmines', 'Av. Naranjal', 'Jr. Bolognesi'];
  const LUG_INT = ['Caja', 'Sala', 'Pasadizo', 'Almacén', 'Cocina', 'Mostrador', 'Escalera', 'Oficina'];
  const LUG_EXT = ['Puerta principal', 'Fachada', 'Cochera', 'Patio', 'Azotea', 'Puerta trasera', 'Pasaje lateral'];

  function seed() {
    const r = rng(20261134);
    const pick = a => a[Math.floor(r() * a.length)];
    const ent = (a, b) => a + Math.floor(r() * (b - a + 1));

    const catalogo = CAT.map(c => Object.assign({ cod: c[0], cat: c[1], sis: c[2], desc: c[3], marca: c[4], und: c[5], costo: c[6], est: !!c[7] }, c[8] || {}));
    const db = {
      empresa: { nombre: 'Vigila Seguro Instalaciones (ficticia)', ruc: '20XXXXXXXXX (ficticio)', telefono: '999 000 000 (ficticio)', direccion: 'Av. Ejemplo 123, Lima', correo: 'ventas@ejemplo.pe' },
      usuarios: [
        { id: 'U1', nombre: 'Kevin Huamán Rojas', cargo: 'Técnico instalador', rol: 'tecnico' },
        { id: 'U2', nombre: 'Rocío Paredes Salazar', cargo: 'Dueña', rol: 'dueno' }
      ],
      catalogo,
      ajustes: ajustesBase(),
      cotizaciones: [],
      borrador: null,
      historial: [],
      contador: 0
    };

    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const lista = [];
    // ~46 cotizaciones en los últimos 30 días (ninguna hoy: hoy empieza en 0)
    for (let d = 30; d >= 1; d--) {
      const fecha = new Date(hoy); fecha.setDate(fecha.getDate() - d);
      const domingo = fecha.getDay() === 0;
      const cuantas = domingo ? (r() < .3 ? 1 : 0) : ent(1, 2) - (r() < .25 ? 1 : 0);
      for (let k = 0; k < cuantas; k++) {
        const t = fecha.getTime() + ent(9, 18) * 36e5 + ent(0, 59) * 6e4;
        const x = r();
        const sistema = x < .5 ? 'dvr' : x < .75 ? 'nvr' : 'wifi';
        const n = sistema === 'wifi' ? ent(1, 3) : ent(2, sistema === 'dvr' ? 8 : 6);
        const resolucion = sistema === 'wifi' ? 3 : sistema === 'dvr' ? (r() < .75 ? 2 : 5) : (r() < .55 ? 2 : 4);
        const camaras = [];
        const usados = {};
        for (let i = 0; i < n; i++) {
          const exterior = sistema === 'wifi' ? r() < .25 : r() < .55;
          let nom = pick(exterior ? LUG_EXT : LUG_INT);
          usados[nom] = (usados[nom] || 0) + 1;
          if (usados[nom] > 1) nom += ' ' + usados[nom];
          const lugar = exterior ? 'exterior' : 'interior';
          camaras.push({
            id: 'c' + i, nombre: nom, lugar,
            metros: sistema === 'wifi' ? [1, 1.5, 2, 2, 3, 4, 5][ent(0, 6)] : ent(8, exterior ? 45 : 28),
            senal: sistema === 'wifi' ? (r() < .8 ? 'buena' : 'debil') : 'buena',
            altura: r() < .15,
            modelo: SC.motor.modeloPorDefecto(sistema, lugar, db.ajustes.reglas, resolucion)
          });
        }
        const esNegocio = r() < .6;
        const persona = pick(NOMBRES) + ' ' + pick(APELLIDOS) + ' ' + pick(APELLIDOS);
        const cot = {
          id: 'q' + (lista.length + 1), num: '', creado: t, actualizado: t,
          tecnico: r() < .7 ? 'U1' : 'U2',
          cliente: {
            nombre: esNegocio ? pick(NEGOCIOS) + ' ' + pick(NEG_NOM) : persona,
            contacto: esNegocio ? persona : '',
            telefono: '9' + ent(10, 99) + ' ' + ent(100, 999) + ' ' + ent(100, 999),
            distrito: pick(DISTRITOS),
            direccion: pick(CALLES) + ' ' + ent(100, 2900)
          },
          sistema, resolucion, memoria: r() < .6 ? 'SD-064' : 'SD-128', camaras, diasGrabacion: [15, 30, 30, 30, 60][ent(0, 4)],
          descuentoPct: r() < .2 ? 5 : 0, notas: ''
        };
        // estado según antigüedad: lo reciente sigue pendiente
        const e = r();
        if (d > 10) cot.estado = e < .6 ? 'aceptada' : e < .9 ? 'perdida' : 'enviada';
        else if (d > 3) cot.estado = e < .45 ? 'aceptada' : e < .65 ? 'perdida' : 'enviada';
        else cot.estado = e < .15 ? 'aceptada' : e < .85 ? 'enviada' : 'borrador';
        if (cot.estado === 'aceptada' || cot.estado === 'perdida') cot.cerrado = t + ent(1, Math.min(d, 6)) * 864e5 - 36e5;
        if (cot.estado === 'perdida') cot.motivo = pick(['Precio alto', 'Eligió otro proveedor', 'Lo dejará para después', 'No respondió']);
        lista.push(cot);
      }
    }
    // dos clientes antiguos (hace ~6 meses) para que se vean los mantenimientos por ofrecer
    [[196, 'Ferretería El Progreso', 'Wilmer Condori Ticona', 'Comas'], [188, 'Gladys Salazar Rojas', '', 'Surco']].forEach((v, k) => {
      const t = hoy.getTime() - v[0] * 864e5 + 11 * 36e5;
      const sistema = k ? 'wifi' : 'dvr';
      lista.unshift({
        id: 'qa' + k, num: '', creado: t, actualizado: t, tecnico: 'U1', estado: 'aceptada', cerrado: t + 864e5,
        cliente: { nombre: v[1], contacto: v[2], telefono: '9' + ent(10, 99) + ' ' + ent(100, 999) + ' ' + ent(100, 999), distrito: v[3], direccion: pick(CALLES) + ' ' + ent(100, 2900) },
        sistema, resolucion: k ? 3 : 2, memoria: 'SD-064', diasGrabacion: 30, descuentoPct: 0, notas: '',
        camaras: (k ? ['Sala', 'Puerta principal'] : ['Mostrador', 'Almacén', 'Fachada', 'Cochera']).map((nom, i) => { const lugar = /Puerta|Fachada|Cochera/.test(nom) ? 'exterior' : 'interior'; return { id: 'c' + i, nombre: nom, lugar, metros: k ? 2 : ent(10, 25), senal: 'buena', altura: false, modelo: SC.motor.modeloPorDefecto(sistema, lugar, db.ajustes.reglas, k ? 3 : 2) }; }),
        instalacion: { fecha: t + 3 * 864e5, hecha: t + 3 * 864e5, tecnico: 'U1', nota: '' }
      });
    });
    lista.forEach((c, i) => { c.num = 'COT-' + String(i + 1).padStart(4, '0'); c.total = SC.motor.calcular(c, db).t.total; });

    // después de vender: instalación y pagos según cuánto hace que se aceptó
    const r2 = SC.motor.r2;
    lista.filter(c => c.estado === 'aceptada').forEach(c => {
      const desde = (hoy.getTime() - c.cerrado) / 864e5;
      if (!c.instalacion) {
        if (desde > 9) c.instalacion = { fecha: c.cerrado + 2 * 864e5, hecha: Math.min(c.cerrado + 2 * 864e5, Date.now() - 36e5), tecnico: 'U1', nota: '' };
        else if (r() < .75) c.instalacion = { fecha: hoy.getTime() + ent(0, 5) * 864e5 + ent(9, 16) * 36e5, tecnico: 'U1', nota: r() < .3 ? 'Llevar escalera de 6 m' : '' };
      }
      c.pagos = [{ id: c.id + 'p1', t: c.cerrado, monto: r2(c.total / 2), medio: pick(['Yape', 'Efectivo', 'Transferencia', 'Plin']), nota: 'Adelanto 50 %', usuario: 'Rocío Paredes Salazar' }];
      if (c.instalacion && c.instalacion.hecha && r() < .8) c.pagos.push({ id: c.id + 'p2', t: c.instalacion.hecha, monto: r2(c.total - r2(c.total / 2)), medio: pick(['Yape', 'Efectivo', 'Transferencia']), nota: 'Saldo', usuario: 'Kevin Huamán Rojas' });
    });

    // stock: compras iniciales y lo que se usó en cada instalación terminada
    const t0 = hoy.getTime() - 32 * 864e5;
    db.movimientos = [['CAM-A2D', 14], ['CAM-A2T', 14], ['CAM-A5D', 4], ['CAM-A5T', 4], ['CAM-I2D', 6], ['CAM-I2T', 6], ['CAM-I4D', 4], ['CAM-I4T', 4], ['DVR-04', 3], ['DVR-08', 2], ['DVR-04H', 1], ['NVR-04P', 2], ['NVR-08P', 1],
      ['WIFI-C220', 6], ['WIFI-C320', 4], ['WIFI-T510', 2], ['SD-064', 8], ['SD-128', 4], ['HDD-1', 4], ['HDD-2', 3], ['HDD-4', 1], ['CAB-M', 915], ['CAB-W1', 50], ['CAN-02', 160], ['CAN-07', 60],
      ['CON-01', 100], ['CON-02', 100], ['CON-03', 30], ['CON-04', 30], ['ENE-02', 6], ['CAB-06', 5], ['ACC-01', 25], ['ACC-03', 120], ['ACC-04', 10], ['ACC-10', 25], ['ACC-09', 2]]
      .map((x, i) => ({ id: 'm0' + i, t: t0, cod: x[0], cant: x[1], motivo: 'Compra inicial', cot: '', usuario: 'Rocío Paredes Salazar' }));
    const usado = {};
    lista.filter(c => c.instalacion && c.instalacion.hecha && c.instalacion.hecha > t0).forEach(c => {
      SC.motor.calcular(c, db).lineas.filter(l => l.grupo === 'equipos' || l.grupo === 'materiales').forEach((l, i) => {
        usado[l.cod] = (usado[l.cod] || 0) + l.cant;
        db.movimientos.push({ id: c.id + 'm' + i, t: c.instalacion.hecha, cod: l.cod, cant: -l.cant, motivo: 'Instalación ' + c.num + ' · ' + c.cliente.nombre, cot: c.id, usuario: 'Kevin Huamán Rojas' });
      });
    });
    // la compra inicial alcanza para lo usado y deja algo en stock (nunca queda en negativo)
    Object.keys(usado).forEach(cod => {
      const m = db.movimientos.find(x => x.cod === cod && x.motivo === 'Compra inicial');
      const minimo = Math.ceil(usado[cod]) + (/^(CAB|CAN)/.test(cod) ? ent(20, 60) : ent(0, 3));
      if (m) m.cant = Math.max(m.cant, minimo);
      else db.movimientos.push({ id: 'm1' + cod, t: t0, cod, cant: minimo, motivo: 'Compra inicial', cot: '', usuario: 'Rocío Paredes Salazar' });
    });
    db.movimientos.sort((a, b) => b.t - a.t);
    db.contador = lista.length;
    db.cotizaciones = lista.reverse();
    db.historial = [
      { t: hoy.getTime() - 3 * 864e5 + 10 * 36e5, usuario: 'Rocío Paredes Salazar', accion: 'Cambió el margen', detalle: '20 % → 25 %' },
      { t: hoy.getTime() - 9 * 864e5 + 16 * 36e5, usuario: 'Rocío Paredes Salazar', accion: 'Actualizó un precio', detalle: 'HDD-2 · S/ 310.00 → S/ 293.57' }
    ];
    return db;
  }

  SC.seed = seed;
  SC.ajustesBase = ajustesBase;
})();
