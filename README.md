# SecurityLifeCam · Cotizador de cámaras de seguridad (demo)

Cotizador para instaladores de cámaras en Perú. El técnico elige el sistema (WiFi, DVR o NVR), escribe los metros de cada cámara y obtiene al instante los materiales, la mano de obra, el total con IGV y los términos que corresponden. Cada línea explica por qué está ahí.

- `index.html`: presentación y **planes** (Básico, Control, Completo y «Arma tu plan»), con un widget que usa el mismo motor del sistema.
- `web.html`: web de ejemplo del negocio ficticio *Vigila Seguro*. El cliente arma su sistema, ve un precio de referencia y pide la visita; el pedido entra al sistema como **borrador** con sus cámaras. Tiene el botón **Ingresar al sistema**.
- `app.html`: el sistema interno por rol, o con cuenta real (correo y contraseña).

## Accesos por rol

| Enlace | Quién | Qué ve |
|---|---|---|
| `app.html?demo=tecnico` | Kevin, técnico instalador | Cotizar, cotizaciones y catálogo con precio de venta. No ve costos ni ganancia. |
| `app.html?demo=dueno` | Rocío, dueña | Inicio, cotizar, cotizaciones, catálogo con costos, reportes y ajustes. |
| `app.html` | — | Pantalla para elegir el rol. |

## Planes

Definidos en `js/planes.js`. `app.html?plan=basico|control|completo` o `app.html?plan=custom&mods=cotizar,cotizaciones,...`.

| Plan | Módulos |
|---|---|
| Básico | Cotizador en la visita, cotización para el cliente (fijos), catálogo de precios |
| Control | + agenda de instalaciones, clientes, inicio de la dueña |
| Completo | + materiales y stock, reportes |

Los módulos fuera del plan se ven con candado y explican qué hacen. **Los planes solo limitan el demo:** quien entra con su cuenta (correo y contraseña) ve todo.

## Enlaces para presentar

- `app.html?demo=tecnico#/cotizar?sim=1` carga una visita de ejemplo (Bodega Don Lucho, 4 cámaras DVR).
- `app.html?demo=dueno#/cotizar?sim=1&porque=CAB-01` hace lo mismo y abre la explicación del cálculo del cable.
- `app.html?demo=tecnico#/doc?id=primero` abre la cotización más reciente, lista para el cliente.
- El botón **Simular visita** (arriba a la derecha) carga el ejemplo desde cualquier pantalla.
- Atajos: `N` nueva cotización, `/` buscar, `Esc` cerrar, `?` ayuda.

## Módulos

1. **Nueva cotización**: sistema, cliente, cámaras (lugar, metros, señal WiFi, modelo, altura), notas y resumen en vivo con avisos.
2. **Cotización para el cliente**: documento imprimible (o PDF) con IGV, validez, puntos de cámara, términos y firma. También se envía por WhatsApp (simulado) y se marca como aceptada o perdida.
3. **Cotizaciones**: historial con filtros y búsqueda. Avisa cuando una enviada pasa 3 días sin respuesta.
4. **Catálogo**: precios de referencia de Lima. La dueña edita los costos.
5. **Reportes**: Hoy, 7 o 30 días. Muestra lo cotizado, lo vendido, la tasa de cierre, la ganancia estimada, los distritos y los motivos de pérdida, y exporta a Excel (CSV con `;`).
6. **Ajustes**: empresa, margen, reglas del cálculo, términos, usuarios, historial de cambios y botón para reiniciar los datos.

## Lógica central (provisional, se define con el instalador)

Vive en `js/motor.js`. Todo lo ajustable está en *Ajustes* (`db.ajustes.reglas`).

**Equipos**:
- WiFi: la Tapo C510W (S/ 175) por defecto. Se elige la memoria de 64, 128 o 256 GB y se muestran los días aproximados de grabación.
- DVR y NVR: cámaras Hikvision. Se elige la calidad de imagen (DVR: 2MP, 5MP o 8MP; NVR: 2MP, 4MP u 8MP). Adentro va un domo y afuera un tubo, y cada cámara se puede cambiar de modelo.
- Si alguna cámara analógica es de más de 2MP, se usa un DVR 5MP/8MP en vez del DVR 1080p Lite.
- El disco se calcula con los GB por día que graba cada cámara según su resolución.

**WiFi** (por cámara):
- La grabación va en una microSD dentro de la cámara.
- La cámara trae 2 m de cable. Si el tomacorriente está más lejos, se compra la diferencia por metro: `metros − 2`.
- Lleva una caja de plástico para esconder el cable sobrante (se puede poner siempre, solo si se compra cable, o nunca).
- Si la señal es débil o no llega, aparece un aviso y se agrega un repetidor.
- Con más de 3 cámaras, recomienda un DVR o NVR.

**DVR / NVR** (desde una sola base):
- Cable: `Σ metros × (1 + holgura 10 %)`, en cajas de 305 m.
- Avisa si un tramo pasa el límite: 200 m en DVR (con balun) y 90 m en NVR (PoE).
- Grabador según el número de cámaras: 4, 8 o 16 canales.
- DVR: 1 balun y 1 conector DC por cámara, y 1 fuente con pulpo cada 4 cámaras.
- NVR: grabador con PoE. Con más de 8 cámaras se agrega un switch PoE.
- Disco: el más barato que alcance para `cámaras × GB/día × días`.
- Canaleta: `metros × % con canaleta ÷ 2 m` por tira.
- Cada cámara exterior lleva una caja estanca.
- Mano de obra por punto, configuración de la base, trabajo en altura y movilidad.

**Precios**:
- Venta = costo × (1 + margen). La mano de obra va sin margen.
- Total con IGV, del que se separan el valor de venta y el IGV (18 %).
- Ganancia = total − costo de equipos y materiales.

## Qué está simulado

- La empresa, los clientes y las cotizaciones son ficticios.
- El envío por WhatsApp no sale del navegador.
- Los precios son de referencia (tiendas de Lima, nov-2026). Los marcados como *Estimado* deben confirmarse con el proveedor.
- Todo se guarda en el `localStorage` del navegador.

## Datos de ejemplo

- Unas 35 cotizaciones de los últimos 30 días, generadas con una semilla fija: son las mismas en cada carga y las fechas se calculan desde hoy. Hoy empieza en 0.
- Se regeneran si cambia `SCHEMA` (`js/store.js`) o si es otro día. También desde *Ajustes → Reiniciar datos de ejemplo*.

## Cuenta real (base de datos)

Además del demo, la app funciona con cuenta y base de datos en la nube:

- **Base de datos:** Neon Postgres, proyecto `securitylifecam` (región São Paulo).
- **Inicio de sesión:** Neon Auth (correo y contraseña).
- **Acceso a los datos:** la Data API de Neon. El SDK `@neon/neon-js` se carga desde esm.sh, sin build. Todo está en `js/nube.js`.
- **Entrar:** botón **Iniciar sesión** en la barra del demo, o `app.html?login=1`. Para crear cuenta: `app.html?login=crear`.
- **Roles:** el primer usuario crea la empresa y queda como dueño. Los técnicos se registran con el **código de la empresa**, que el dueño ve arriba y en *Ajustes → Tu equipo*.
- **Seguridad (RLS en la base):** cada usuario solo ve los datos de su empresa. Los costos están en la tabla `costos`, que solo puede leer el dueño. El técnico recibe solo el precio de venta y no puede cambiar precios ni su propio rol.
- **Guardado:** `SC.store.save()` envía solo lo que cambió (cotizaciones, reglas, costos y precios, historial). El borrador de la cotización en curso se guarda en el navegador de cada usuario.
- **Dominios permitidos (CORS):** `http://localhost:8778` y `https://lifesystemsolution.github.io`. Si se publica en otro dominio, hay que agregarlo en Neon (Data API y Auth).

## Estructura

```
index.html, web.html, app.html
css/   base.css (marca, tema oscuro, botones) · app.css (sistema) · landing.css (presentación)
js/    icons.js → planes.js → motor.js → store.js → seed.js → ui.js → cotizar.js → cotizaciones.js → inicio.js → catalogo.js → reportes.js → ajustes.js → app.js
       nube.js (cuenta real: Neon Auth + Data API) · landing.js (solo index.html)
img/capturas/   capturas reales a 1440×900 (Chrome sin interfaz)
```

## Verlo en local

```powershell
python -m http.server 8778
```

Luego abre `http://localhost:8778`.

**Al cambiar archivos**: sube `?v=N` en todos los CSS y JS de `index.html`, `web.html` y `app.html` (versión actual: 46), para que el navegador y GitHub Pages no sirvan la versión vieja. Si cambias la forma de los datos, sube también `SCHEMA` en `js/store.js`.
