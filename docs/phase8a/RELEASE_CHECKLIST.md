# Checklist de lanzamiento del MVP

**No autoriza despliegue.** La auditoría 8A y un lanzamiento productivo son puertas
distintas. Ver [informe](REPORT.md), [preparación](DEPLOYMENT_PLAN.md) y
[QA física](MOBILE_TEST_PLAN.md). La Fase 8A cerró técnicamente el 7 de diciembre de 2026. La preparación actual del piloto está en la [guía operativa](../phase8b/PRIVATE_RELEASE.md).

| Puerta | Estado de esta revisión | Criterio para abrir piloto |
| --- | --- | --- |
| Integridad exacta 2–10 personas, porcentajes/fixed, multipagador y abonos | 263 pruebas Vitest y 38 integraciones de acceso/finanzas aprobadas el 7 de diciembre. Incluyen los casos COP/USD/EUR y el historial de 500 gastos | Suites financieras y reglas verdes con mismo SHA |
| DAG, conflicto, borrado/restauración y merge | Mantener historial y subtotal provisional; regresiones existentes y dos clientes | Ninguna rama perdida ni ganador por timestamp |
| IndexedDB y recuperación | Pasan la recuperación de apertura y los casos de caché en Firefox y WebKit. La indicación de sincronización espera la transacción durable | Sin falsa durabilidad, sin duplicación tras interrupción |
| Dos dispositivos y pestañas | En PC, cuatro gastos de dos identidades en contextos de navegador separados convergen en ambos órdenes en Firefox y WebKit. La prueba entre teléfonos está diferida para esta beta | IDs comprobados en servidor y balances iguales, ambos órdenes |
| Rechazos, revocación, cambio de usuario y SW | Suite offline local con 43 aprobadas, una omisión de perfil en WebKit. Las propuestas rechazadas se conservaron al cambiar o revocar el acceso | Propuestas conservadas; datos A nunca en B |
| Security Rules, Auth, invitaciones y adjuntos | 204/204 pruebas de reglas. Denegación por viaje ajeno, revocación, falso autor e inmutabilidad comprobadas en emuladores | Conservar denegación y límites de reglas verificados antes de conectar un proyecto real |
| CI | 13 trabajos verdes en 9bf3c4b. La repetición de 3ca828c detectó el salto de «Guardar gasto» en Firefox. El cierre de 8A en 409a759 pasó los [13 trabajos](https://github.com/camilo477/webapp-gastos-conjuntos/actions/runs/47854694017) | Consultar el resultado de Actions para cada SHA que se entregue |
| Accesibilidad y responsive | 40/40 del shell en Firefox/WebKit. La página de viaje a 320 px y texto al 200 % incluye los controles financieros cargados | Evidencia de PC aceptada para la beta; lector/teclado físicos diferidos |
| Cámara/galería y PWA física | 8B-1 verificó en Chromium de escritorio instalación, ventana independiente y recarga sin red. La CI de 82b8a55 detectó un salto al mostrar el reintento de imagen en Firefox. La corrección y su regresión están en el [informe de QA en PC](../phase8b/MOBILE_QA_REPORT.md). Los 16 casos físicos quedan diferidos en cada plataforma | Riesgo móvil aceptado para el piloto privado |
| Openverse público | El sondeo de 8A registró un 504. En 8B-1 hubo un timeout y después ocho resultados reales en Chromium. Se verificaron atribución, miniatura offline e icono local | Mantener alternativas por disponibilidad intermitente |
| Rendimiento | 10.000 eventos ~0,83 s proyección Node, sin alterar semántica | Mediciones físicas diferidas para el piloto |
| Dependencias/secretos | Auditoría npm del 7 de diciembre con cero avisos en dependencias de producción. Herramientas con 17 moderados y uno alto (tar). Sin críticos | Revalidar diff final y contenido de build/artefactos |
| Cierre | Sigue deshabilitado, decisiones/barrera concurrente pendientes | Protocolo de congelación/lectura completa, permisos y recuperación auditados |
| Recuperación invitado | Sigue deshabilitada | Ratificar prueba de identidad, consentimiento, revocación del UID viejo y migración |
| Firebase real | Adaptador real, reglas y Hosting preparados para activación explícita | Aprobar región y origen, vincular la app web y verificar en el proyecto real |
| Backup y operación | Sin backup independiente productivo garantizado | Ratificar nivel de recuperación y procedimiento probado, responsable/cuotas |

## Antes de autorizar Fase 8B

- [x] Resolver cualquier defecto crítico de finanzas, convergencia, pérdida o privacidad.
- [x] Publicar correcciones finales, comparar SHA local/remoto y consultar CI real.
- [x] Registrar checks fallidos, reintentos, skips y bloqueos sin inflar conteos.
- [x] Registrar el alcance autorizado de 8B-1 y la validación privada en el navegador del PC.
- [x] Registrar la decisión de diferir MOB-01 a MOB-16 en ambos sistemas y aceptar su riesgo para la beta.
- [x] Mantener cierre y recuperación de invitados fuera del primer piloto y comunicarlo.
- [ ] Definir región, origen permanente y administrador del proyecto Spark.
- [ ] Acordar recuperación, límites de uso, privacidad y respuesta a cuotas/abuso.
- [ ] Dar autorización explícita separada para configurar Firebase real y desplegar.

## Comprobaciones del candidato privado

En el PC pasaron lint, typecheck, build, 277 pruebas Vitest, 205 de reglas y un smoke de acceso y finanzas en Firefox con dos sesiones y emuladores efímeros. El artefacto privado compiló sin endpoints del laboratorio. Con configuración sintética y red interceptada, Firefox abrió el acceso en el origen vinculado y bloqueó el alternativo. Ambos archivos de Firebase cumplen el esquema de la CLI. La verificación del proyecto real y del correo espera la activación.

## Antes del primer despliegue autorizado

- [ ] Plan Spark sin billing vinculado; sin Storage/Functions/App Hosting.
- [ ] Cuenta administradora protegida; ninguna clave privada en Git, frontend o Pi.
- [x] Compilar el candidato privado y verificar rutas de escritura, bloqueo por origen/proyecto y ausencia de endpoints del laboratorio.
- [ ] Reglas e índices revisados/publicados al proyecto explícito antes de clientes.
- [ ] Auth email/password + anónimo, dominios y correo/reset verificados realmente.
- [ ] HTTPS, rewrites, headers y cachés probados en el origen definitivo.
- [ ] Artefacto ligado al SHA, rollback compatible, historial y datos preservados.
- [ ] Piloto reducido con datos sintéticos, dos sesiones independientes y observación de cuotas.

No marcar ninguna casilla por el mero hecho de existir este documento.
