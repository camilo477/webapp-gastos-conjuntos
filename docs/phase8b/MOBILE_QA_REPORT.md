# Fase 8B-1 · Validación desde el navegador del PC

**Decisión posterior.** Los 16 casos físicos en ambas plataformas quedan diferidos. La evidencia de escritorio basta para preparar este piloto privado.

El 7 de diciembre de 2026 se ensayó la PWA en Ubuntu por indicación del usuario. La primera pasada local usó la aplicación de `409a7595b10bff65c8f1a349fb4e7828954a60e5`. La prueba de instalación y sus resultados se publicaron en `82b8a55`. La CI de esa revisión detectó además un defecto de interfaz al unificar gastos con fotos. Las cuentas, viajes y gastos son sintéticos. Para imágenes se usaron archivos de prueba y, en el recorrido público de Openverse, una miniatura con atribución.

## Entorno y resultados de la primera pasada local

| Entorno | Qué se ejecutó | Resultado |
| --- | --- | --- |
| Ubuntu 24.04.5 LTS, x86-64 | Node 24.22.3, npm 11.6.4, Java 25.0.5, Playwright 1.65.1. Auth y Firestore del proyecto `demo-gastos-compartidos` en puertos de loopback 9199 y 8180 | Lint, TypeScript, 263 pruebas Vitest y build PWA aprobados |
| Firestore Emulator | Suite de reglas y autorización de viajes, operaciones y adjuntos | 204 aprobadas, cero omisiones |
| Chromium 155.0.8059.39 de Ubuntu, ventana gráfica, sandbox activo, perfil temporal | Instalar la PWA, elegir «ventana independiente», abrir `/registro`, desconectar la red del perfil, recargar y desinstalar | Aprobado. Chromium informó cero errores de instalación. Se comprobó `display-mode: standalone`, el controlador del Service Worker y la carga del formulario sin red |
| Firefox 159.0 y WebKit 27.2 de Playwright en Linux | Shell, temas, navegación, accesibilidad y actualización de la PWA | 40 aprobadas |
| Firefox y WebKit con los emuladores | Registro, verificación, invitaciones, repartos y balances, abonos, presupuestos e historial de 500 gastos | 38 aprobadas |
| Firefox y WebKit con Service Worker e IndexedDB | Conflictos, reconexión, cambios de cuenta, revocación y actualización con operaciones pendientes | 43 casos distintos aprobados contando la repetición dirigida. Primera pasada con 42 aprobadas, una omisión prevista en WebKit y una interrupción de las trazas en Firefox |
| Firefox y WebKit, imágenes y adjuntos | Cámara de canvas, permisos simulados, archivos sintéticos, atribución, reintentos y conservación del dinero | 62 aprobadas |
| Android e iPhone físicos | El usuario eligió ejecutar la prueba en el PC. ADB 34.0.4 estaba disponible y detectó cero dispositivos. El inventario USB tampoco mostró un iPhone | 0 casos físicos ejecutados |

## Correspondencia con el plan móvil

La columna central identifica lo que se puede observar desde el PC. La última columna mantiene las comprobaciones específicas del dispositivo. Los identificadores se conservan del [plan de pruebas físicas](../phase8a/MOBILE_TEST_PLAN.md).

| Caso | Evidencia en navegador de PC | Pendiente en un teléfono |
| --- | --- | --- |
| MOB-01 | Instalación real en Chromium, apertura independiente por ruta interna y recarga offline. Manifiesto e iconos en Firefox y WebKit | Instalación desde Chrome Android y «Añadir a inicio» de Safari |
| MOB-02 | Registro y verificación en el emulador, login, creación y lectura de QR sintético, ingreso del invitado y revocación | Escanear con cámara real con poca luz y comprobar permisos del SO |
| MOB-03 | Fuente de vídeo de canvas, cambio de cámara, dos capturas, cancelación, denegación y finalización de tracks | Cambio de lente, indicador físico, bloqueo de pantalla e interrupciones del SO |
| MOB-04 | Archivo sintético, orientación JPEG, WebP comprimido, eliminación de EXIF y rechazo de HEIC inválido o no admitido | Selector nativo, fototeca y archivos del dispositivo |
| MOB-05 | Dos participantes, reparto igual, porcentajes, cuotas fijas, múltiples pagadores, abonos, presupuestos y validación de importes | Teclado numérico del SO, dictado y edición táctil de nota larga |
| MOB-06 | Anchos desde 320 hasta 1440 píxeles, temas claro/oscuro y texto ampliado. La vista del viaje conservó el total de COP 20.000 sin desbordamiento horizontal a 844 × 390 | Orientación física, zonas seguras y barras dinámicas |
| MOB-07 | Axe, teclado, foco del diálogo y retorno del foco después de Escape | TalkBack, VoiceOver y gestos de navegación |
| MOB-08 | Dos identidades en contextos separados, dos compras offline de cada una y recarga antes de recuperar la red | Modo avión y pérdida del transporte real entre dos equipos |
| MOB-09 | Cierre y reapertura de un proceso Firefox conservando su perfil y la operación pendiente | Suspensión y terminación por presión de memoria en móvil |
| MOB-10 | Reconexión A→B y B→A. Cuatro IDs originales una vez cada uno en Firestore, total común de COP 125.000 y transferencia de COP 27.500 | Reconexión entre teléfonos independientes |
| MOB-11 | Ediciones offline de COP 25.000 y 30.000, resolución y reapertura al llegar una rama tardía | Repetir con ambos equipos alternando primer plano |
| MOB-12 | Imagen offline, recarga, cuota simulada y rechazo de adjunto. El reintento conserva el gasto y su importe | Captura nativa, espacio disponible y carga bajo interrupción del SO |
| MOB-13 | Los pendientes se aíslan por UID. Una revocación conserva la propuesta rechazada para su autor | Cambio de cuentas y revocación entre equipos |
| MOB-14 | Dos builds y cambio real de Service Worker con operación e imagen pendientes. Recuperación de borrador en una prueba separada | Actualización de una PWA móvil instalada con el formulario abierto |
| MOB-15 | Eliminación controlada de la copia IndexedDB en un perfil sintético y nueva descarga del viaje | Borrado desde Ajustes del sistema y cambio de origen |
| MOB-16 | Una consulta pública desde Chromium agotó el plazo de 10 s. La búsqueda «hotel» desde el formulario devolvió ocho resultados. Se verificaron dos recorridos de COP 20.000 por separado. Con icono hubo cero adjuntos. Con una miniatura pública se comprobó la atribución, un adjunto confirmado y su visualización tras recargar sin red. En ambos casos el servidor contenía una sola copia del ID financiero | Disponibilidad desde la red móvil y selección de una foto del dispositivo |

## Corrección del control de unificación

En la primera publicación, Firefox pulsó «Unificar estos gastos» justo cuando se cargó una miniatura y apareció «Reintentar imagen» más arriba. La traza muestra el cambio entre el inicio y el final del clic. El desplegable quedó cerrado y la casilla de confirmación inaccesible en ese intento. Una regresión local reprodujo un desplazamiento de **25 px** a 390 px de ancho al aparecer la acción de reintento. [Primera ejecución de Actions](https://github.com/camilo477/webapp-gastos-conjuntos/actions/runs/47871996048).

El detalle de la foto ahora reserva el espacio que requieren el texto de estado y la acción de reintento. Esa acción solo está visible y habilitada cuando corresponde. La regresión mide la posición de «Editar gasto» antes de la lectura de IndexedDB, al aparecer el reintento y tras confirmarse la imagen. El flujo de unificación conserva la casilla de confirmación, el historial de ambas compras y la elección de la imagen.

Con la corrección pasaron 12 ejecuciones dirigidas en Firefox y WebKit. Se repitieron dos veces por motor la carga demorada, el reintento y la unificación original con dos fotos. Al comprobar de nuevo las mediciones finales de posición pasaron otras cuatro ejecuciones, con una tolerancia inferior a 1 px. También pasaron ESLint, TypeScript, las 263 pruebas Vitest, el build y la instalación con recarga offline en Chromium gráfico. Estas repeticiones se solapan con los casos de la primera pasada.

## Repetir en el PC

Con Node 24 y las dependencias de `npm ci`, abrir dos terminales en la raíz del proyecto. En la primera ejecutar `npm run emulators`. En la segunda construir y servir los dos builds locales.

```bash
node scripts/build-offline-e2e.mjs
GASTOS_STATIC_ROOT=dist-e2e/offline GASTOS_STATIC_PORT=4191 node tests/e2e/server.mjs
```

Abrir `http://127.0.0.1:4191/` en el navegador. Para repetir la instalación automatizada en una tercera terminal, ejecutar el siguiente comando con el Chromium Snap de Ubuntu. Para un Chromium ya instalado por Playwright basta `node scripts/check-desktop-pwa.mjs`. El script crea su propio perfil en el directorio temporal, selecciona la preferencia de apertura en ventana, comprueba la carga offline y retira la aplicación de prueba. [Protocolo PWA de Chromium](https://chromedevtools.github.io/devtools-protocol/tot/PWA/).

```bash
TMPDIR="$HOME/snap/chromium/common" GASTOS_CHROMIUM_EXECUTABLE=/usr/bin/chromium-browser \
  node scripts/check-desktop-pwa.mjs
```

Al terminar la prueba interactiva, detener ambos servicios con Ctrl+C. Las suites Playwright arrancan sus propios servidores y emuladores. Desde la raíz, con los navegadores instalados, se pueden repetir en secuencia.

```bash
npm run check
npm run test:rules
npm run test:e2e -- --project=firefox --project=webkit --retries=0
(
  set -e
  for suite in emulator offline attachments; do
    npx --no-install firebase emulators:exec --only auth,firestore --project demo-gastos-compartidos \
      "node node_modules/playwright/cli.js test --config playwright.$suite.config.ts --project=firefox --project=webkit --retries=0"
  done
)
```

La captura del formulario vacío tras la recarga offline se genera en `test-results/desktop-pwa/registro-offline.png`. En el equipo de ensayo se conservaron esa captura, el inicio a 390 px en Firefox y WebKit y la vista horizontal del viaje sintético en `.cache/phase8b1/pc-qa/`. Estas rutas están excluidas de Git. Los códigos de verificación y las invitaciones del emulador quedan fuera del informe.

Para repetir la comprobación pública, abrir un viaje sintético descargado y crear un gasto de COP 20.000. En «Elegir imagen», buscar «hotel», elegir un resultado y guardar. Abrir el detalle, comprobar la atribución y la confirmación de la imagen, poner el navegador sin red, recargar y desplazar la miniatura hasta que entre en pantalla. Para el recorrido con icono, usar un gasto separado, cancelar la búsqueda, elegir «Transporte» y comprobar que el gasto se confirma sin adjunto.

En las sondas exploratorias de Openverse, una lectura inicial contó eventos antes de que terminara el envío. Otra intentó buscar la imagen antes de desplazar su contenedor hasta la zona visible. La repetición verificó el ID exacto en Firestore y cargó la miniatura al entrar en pantalla. El proveedor respondió de forma intermitente durante la sesión.

La prueba de unificación de compras de Firefox se interrumpió con `ENOENT` al copiar los archivos temporales de red y de traza de Playwright. Una sonda auxiliar de esta sesión reutilizó el directorio de resultados. Se aisló su salida y la misma prueba pasó dos veces seguidas con reintentos desactivados. La omisión en WebKit corresponde al caso que cierra y vuelve a abrir un proceso Firefox con el mismo perfil. En conjunto se verificaron 183 casos distintos de las cuatro suites de navegador. La instalación gráfica y las dos verificaciones en vivo de Openverse se contabilizan aparte.

Gemini CLI rechazó la revisión de solo lectura del script en el directorio temporal por su política de confianza. Se revisó el cambio localmente y se ejecutó en Chromium con la protección del navegador activa.

## Decisión y pendientes

La instalación y los resultados de escritorio permiten continuar la QA privada en PC. Las 16 filas físicas quedan abiertas en cada plataforma. Para una futura sesión Android se puede reutilizar el procedimiento USB del plan. En iPhone, una página servida por HTTPS por sí sola deja Auth y Firestore apuntando al loopback del teléfono. El laboratorio conectado requeriría un origen HTTPS privado estable, certificado confiado y transporte autorizado y aislado hacia los emuladores. En esta sesión los servicios escucharon exclusivamente en loopback.

La búsqueda pública de Openverse sigue dependiendo de la disponibilidad del proveedor. Cierre de viajes y reasignación de invitados siguen pendientes de sus políticas. La publicación del informe en GitHub solo registra la QA de escritorio. El piloto, producción y las fases 8B-2 y 8B-3 quedan pendientes de autorización.

El check `Application checks` del commit publicado en `main` identifica la validación remota de esta entrega. La instalación gráfica de Chromium se midió localmente en Ubuntu. [Historial de Actions en main](https://github.com/camilo477/webapp-gastos-conjuntos/actions/workflows/ci.yml?query=branch%3Amain).
