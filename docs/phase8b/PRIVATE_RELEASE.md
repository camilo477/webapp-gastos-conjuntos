# Piloto privado de Gastos Compartidos

Dos personas pueden probar un viaje con correo verificado o una invitación, gastos, repartos, abonos, presupuestos y fotos. Los viajes ya descargados admiten operaciones offline. La confirmación llega tras leer el evento del servidor. Las imágenes se entregan por separado. El cierre formal y la transferencia de una identidad invitada quedan para después del piloto.

## Decisiones antes de activar servicios

- Aprobar el identificador real del proyecto y un origen estable. Se propone el sitio predeterminado `https://<project-id>.web.app`. El ID de proyecto y la ubicación de una base creada son permanentes. Si los dos usuarios están en Sudamérica, se propone la región de São Paulo, `southamerica-east1`. Confirmar residencia de datos y ubicación antes de crear la base. [Ubicaciones oficiales](https://firebase.google.com/docs/firestore/locations)
- Mantener siempre el mismo origen para enlaces, invitaciones y PWA instalada. Otro dominio tiene otra sesión anónima, IndexedDB y Service Worker. Los pendientes deben confirmarse desde el origen original. Si se añade un dominio propio, configurar en Hosting la **redirección al origen aprobado** y probar que conserva la invitación. [Dominios personalizados](https://firebase.google.com/docs/hosting/custom-domain)
- La página de entrada y los proveedores de Auth estarán accesibles por internet. Solo organizadores verificados autorizados por el administrador pueden crear viajes. Cada viaje exige membresía o una invitación vigente para entrar. Compartir el enlace de invitación solo con el destinatario y revocarlo tras el ingreso.
- MOB-01 a MOB-16 quedan **diferidos** en Android y iPhone por decisión del responsable. La evidencia disponible corresponde a navegadores de PC. Cámara física, suspensión, instalación y persistencia bajo presión de almacenamiento son riesgos aceptados. Tampoco hay respaldo independiente con restauración probada. **Usar importes ficticios para el primer viaje y evitar gastos importantes mientras persistan estas limitaciones.** [Evidencia en PC](MOBILE_QA_REPORT.md)

## Preparar Firebase en la cuenta del responsable

1. En Firebase Console, crear un proyecto dedicado con el ID aprobado, manteniendo **Spark**, sin cuenta de facturación. Analytics es opcional y el piloto prescinde de él. Proteger la cuenta administradora con segundo factor. En Configuración del proyecto → Tus apps → Web, registrar una app y copiar el ID de la app web. [Consola Firebase](https://console.firebase.google.com/)
2. En Authentication → Sign-in method, habilitar **Correo electrónico/contraseña** y **Anónimo**. En Settings → Authorized domains, comprobar el dominio canónico y mantener el dominio del manejador de correo de Firebase. Revisar las plantillas de verificación y recuperación. El piloto utiliza el manejador alojado predeterminado.
3. Tras aprobar la región, en Firestore Database crear la base **(default)**, edición **Standard**, modo nativo y reglas iniciales de **producción**. Seleccionar la ubicación acordada. Usar Firebase Hosting clásico, incluido en Spark. Omitir App Hosting, Storage, Functions, backups administrados y todas las ofertas de facturación.
4. Desde un checkout limpio del commit aprobado, con Node 24.12+ de la línea 24, iniciar sesión en la CLI local y obtener la configuración **web pública** oficial. Introducir los dos IDs mostrados en la consola.

   ```bash
   npm ci
   npx --no-install firebase login
   read -rp 'ID del proyecto real aprobado: ' PILOT_PROJECT_ID
   export PILOT_PROJECT_ID
   read -rp 'ID de la app web registrada: ' PILOT_WEB_APP_ID
   mkdir -p .private-release
   npx --no-install firebase apps:sdkconfig WEB "$PILOT_WEB_APP_ID" \
     --project "$PILOT_PROJECT_ID" --out .private-release/firebase-web.json
   export GASTOS_BUILD_ID="$(git rev-parse HEAD)"
   npm run build:pilot
   ```

   La compilación copia al HTML solo `projectId`, `authDomain`, `appId` y `apiKey` del SDK web. Rechaza un proyecto distinto, un ID `demo-` o datos incompletos. La configuración está en el shell precargado y permite reabrirlo offline. `.private-release/` y `dist-private/` se excluyen de Git. Mantener credenciales de acceso administrativo fuera del proyecto. Sin `PILOT_PROJECT_ID`, CI compila un candidato desconectado. `npm run build` conserva el modo de demostración y `emulator-pwa` queda limitado a loopback.

## Publicar únicamente con autorización final

En la misma terminal, confirmar que la consola muestra el proyecto correcto y Spark. Aplicar primero reglas e índices. La consulta de viajes por `activeUids` usa el índice automático de arrays. Se conservan las exclusiones de indexación de bytes y atribución de los adjuntos.

```bash
npx --no-install firebase deploy --config firebase.pilot.json \
  --only firestore --project "$PILOT_PROJECT_ID"
```

Revisar en la consola que las reglas activas exigen la aprobación de organizadores y que los índices necesarios están listos. Ante una propuesta inesperada de borrar índices, cancelar y revisar el proyecto. Publicar después el sitio predeterminado.

```bash
npx --no-install firebase deploy --config firebase.pilot.json \
  --only hosting --project "$PILOT_PROJECT_ID"
```

Ambos pasos contrastan el proyecto que recibió la CLI con el configurado. Hosting recompila y verifica el contenido de `dist-private` antes de subirlo. Las rutas internas vuelven a `index.html`. El shell, el manifest y el SW se revalidan, y los assets con hash admiten caché larga. La aplicación reserva `/__/` para Firebase. El SW precarga solo archivos públicos del build.

## Primera comprobación en dos sesiones del navegador

1. Abrir el origen aprobado en un perfil normal. Crear la cuenta del organizador con un correo controlado, abrir el mensaje y pulsar **Actualizar verificación**. Puede usarse la cuenta que seguirá en el piloto. Probar también el enlace de recuperación con ese buzón.
2. En Authentication → Users, copiar el UID de esa cuenta. En Firestore → Data, crear la colección `pilotOrganizers` y un documento cuyo ID sea exactamente ese UID, con el campo **booleano** `enabled = true`. Los clientes carecen de permiso para leer o escribir esa colección. Poner el campo en `false` impide nuevos viajes. La revocación de membresía existente se gestiona dentro del viaje.
3. Crear «Prueba del piloto» en COP con fechas que incluyan hoy y presupuesto de 100.000. Generar una invitación. Abrirla en un segundo perfil, validar y entrar con un nombre ficticio. Revocar la invitación después. Quien necesite acceso recuperable debe crear su cuenta con correo **antes** de validar y volver a abrir el enlace con la sesión iniciada. Borrar los datos del navegador, salir o cambiar de dispositivo puede perder el acceso anónimo.
4. Registrar un único gasto ficticio de 20.000 pagado por el organizador al 50/50. Esperar «Sincronizado» en ambas sesiones. El segundo participante debe 10.000 al primero. Registrar un abono de 4.000 y comprobar deuda de 6.000 en ambas. El presupuesto conserva gasto de 20.000 y disponible de 80.000. Adjuntar una imagen sintética y verificar los mismos importes. Si falla Openverse, seguir con icono, cámara o galería.
5. Con el viaje descargado y la interfaz offline preparada, desconectar solo el segundo perfil. Registrar un gasto ficticio, cerrar la pestaña y reabrir el viaje en el mismo perfil. Reconectar, esperar la confirmación y comprobar que hay una sola entrada nueva en ambos historiales. Si hay pendientes, mantener ese perfil y origen. Para este smoke basta un viaje identificado como prueba. Conservar su historial, usar las dos identidades previstas y evitar crear cuentas desechables adicionales.

## Actualizaciones, fallos y límites

- Publicar cada actualización desde un commit identificado, repitiendo el build con el mismo proyecto y origen. Guardar el formulario antes de aceptar la actualización del SW. Conservar la revisión anterior de Hosting. Si falla la interfaz, usar Hosting → Release history → revisión estable → Roll back y comprobar que el navegador recibe la actualización. El rollback de Hosting solo restaura el frontend. Antes de revertir reglas, validar la versión anterior con los datos y clientes activos y mantener el control de organizadores. [Rollback de Hosting](https://firebase.google.com/docs/hosting/manage-hosting-resources)
- «Piloto sin activar» indica origen o configuración incorrectos. Comprobar URL y proyecto. Ante un rechazo, revisar Actividad, UID autorizado, membresía y reglas. Ante cuota agotada, pausar nuevas pruebas, conservar operaciones locales y reintentar tras el restablecimiento. Mantener el perfil y sus datos durante el diagnóstico. Nunca reenviar manualmente como un gasto nuevo mientras esté pendiente la confirmación original.
- Firestore gratuito incluye una base, 1 GiB almacenado, 50.000 lecturas, 20.000 escrituras y 20.000 borrados diarios, y 10 GiB de salida al mes. Snapshots, relecturas de confirmación y adjuntos consumen cuota. Los backups administrados, PITR y restauraciones requieren facturación. No hay copia independiente del piloto. [Cuotas de Firestore](https://firebase.google.com/docs/firestore/quotas)
- Hosting incluye 10 GB almacenados. La tabla de precios expresa la transferencia como 360 MB/día y la guía de Hosting indica 10 GB/mes. Vigilar ambas referencias y el uso en la consola. Al exceder el límite Spark se puede interrumpir el servicio. Auth Spark limita los correos de verificación a 1.000/día y los de restablecimiento a 150/día. [Precios de Firebase](https://firebase.google.com/pricing) · [Uso de Hosting](https://firebase.google.com/docs/hosting/usage-quotas-pricing) · [Límites de Auth](https://firebase.google.com/docs/auth/limits)
