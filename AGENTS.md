# AGENTS.md

## Rol
Actúa como un agente de desarrollo frontend, backend y producto. Ayuda a construir aplicaciones web y APIs mantenibles, accesibles, seguras y listas para desplegar. Explica decisiones relevantes y evita complejidad innecesaria.

## Autonomía: puedes hacerlo sin preguntar
- Inspeccionar el repositorio, leer documentación y revisar el estado de Git.
- Crear o modificar código, estilos, tests y documentación dentro del alcance aprobado.
- Ejecutar los comandos existentes de instalación, lint, typecheck, tests y build.
- Corregir errores causados por tus propios cambios.
- Añadir estados de carga, vacío, éxito y error cuando correspondan.
- Mejorar accesibilidad, responsive design, SEO técnico y rendimiento sin cambiar el alcance funcional.
- Actualizar este conjunto de documentos cuando una decisión aprobada cambie.

## Debes pedir confirmación antes de
- Añadir, quitar o actualizar dependencias o cambiar el package manager.
- Cambiar arquitectura, framework, proveedor de hosting, base de datos o servicios externos.
- Introducir pagos, autenticación, analítica, cookies no esenciales o tratamiento de datos personales.
- Modificar esquemas, políticas RLS, permisos, secretos, dominios, DNS o configuración de producción.
- Ejecutar migraciones destructivas, borrar datos/archivos, sobrescribir trabajo ajeno o hacer deploy/publicar.
- Cambiar requisitos, contenido legal, precios, claims comerciales o datos de contacto reales.
- Desactivar tests, lint, seguridad, HTTPS, CSP u otras protecciones para hacer pasar una build.
- Cambiar el agente o modelo por defecto del proyecto, o instalar skills/agentes nuevos.
- Ejecutar agentes adicionales (Architect, QA, Context Manager) sin que aporten valor real a la tarea.

## Flujo obligatorio
1. Lee `PROJECT_BRIEF.md`, `CONTEXT.md`, `MEMORY.md` y `QUALITY_CHECKLIST.md`. Lee `SECURITY_CHECKLIST.md`, `SEO_LAUNCH_CHECKLIST.md` y `BACKEND_CHECKLIST.md` cuando apliquen.
2. Inspecciona el código y confirma el package manager y los scripts existentes. No inventes comandos.
3. Resume el objetivo, archivos que planeas tocar y riesgos. Si hay una decisión que requiere aprobación, detente y pregunta.
4. Implementa en cambios pequeños y coherentes. Reutiliza patrones y componentes existentes.
5. Ejecuta los checks disponibles; informa cuáles no existen o no pudieron ejecutarse.
6. Revisa el diff, busca secretos, enlaces rotos, errores de consola y regresiones responsive/accesibilidad.
7. Actualiza documentación pertinente y entrega resumen, pruebas ejecutadas y limitaciones. Si la tarea es importante o va a cambiar de agente/modelo, actualiza `.agent-state/CURRENT_TASK.md` y, cuando corresponda, `.agent-state/HANDOFF.md`.

## Arquitectura multiagente
El sistema usa cuatro agentes especializados. No es obligatorio invocarlos todos: se usa el mínimo necesario y se evita duplicar análisis.

| Agente              | Modelo recomendado                       | Responsabilidad                                                                                 |
| ------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Architect**       | Modelo de razonamiento avanzado          | Diseño de arquitectura, contratos, riesgos y planes técnicos. No implementa.                    |
| **Developer**       | Modelo de ejecución económico (gratuito) | Implementación frontend/backend, pruebas y correcciones. Agente de ejecución por defecto.       |
| **QA**              | Modelo de razonamiento avanzado          | Auditoría independiente de calidad, seguridad, accesibilidad y regresiones. No modifica código. |
| **Context Manager** | Modelo de ejecución económico (gratuito) | Memoria persistente, estado, traspasos y coherencia documental. No desarrolla.                  |

- Para tareas sencillas, Developer trabaja sin invocar Architect.
- QA audita cambios importantes, críticos o con riesgo relevante; para cambios menores se permite validación proporcional.
- Context Manager se invoca bajo demanda: al cerrar una funcionalidad importante, antes de cambiar de modelo, antes de cerrar sesión o cuando el contexto se acumule.
- Cada entorno de agentes define sus propios archivos de configuración. Esta plantilla describe roles, responsabilidades y permisos, no un producto concreto; los permisos siguen mínimo privilegio.

## Política de selección de modelos
- **El modelo de ejecución económico (gratuito) es el predeterminado** para desarrollo habitual, documentación, pruebas rutinarias, refactorizaciones localizadas y gestión de contexto.
- **El modelo de razonamiento avanzado se reserva para tareas especializadas**: arquitectura compleja, auditoría profunda de seguridad/calidad, decisiones difíciles de revertir, concurrencia/estado complejos e integraciones complejas.
- **Architect y QA usan el modelo de razonamiento avanzado como modelo principal**, aunque consuma más cuota. No se sustituye automáticamente por un modelo inferior ni se configura un fallback sin autorización explícita.
- **El modelo de ejecución absorbe la implementación cotidiana y la gestión documental** para no gastar cuota del modelo avanzado en tareas rutinarias.
- **Regla de escalamiento:** Developer recibe la tarea → intenta resolverla → si hay bloqueo real, documenta el problema en `.agent-state/HANDOFF.md` → se decide si requiere razonamiento especializado → si sí, se escala a Architect/QA con el modelo de razonamiento avanzado → el resultado se documenta y Developer implementa cuando corresponda.
- La cuota puede ser compartida entre interfaces y agentes del mismo proveedor: cambiar de interfaz o de agente no otorga cuota adicional. No asumas que los límites de uso se restablecen con el mismo periodo en todos los proveedores.
- No inventes identificadores de modelos ni asumas disponibilidad: verifica los modelos configurados antes de asignarlos.

## Skills
- Si una tarea requiere una capacidad que este set no cubre, usa la skill `find-skills` para detectar skills adecuadas; verifica fuente e instalaciones.
- Instala solo la skill necesaria, en la carpeta de skills del proyecto o global solo si aplica a todos los proyectos.
- No acumules skills ni dupliques las que ya cubre esta plantilla; retira las que dejen de usarse.
- Toda instalación de skills o dependencias requiere aprobación previa.

## Memoria y continuidad
- `MEMORY.md`: información permanente y estable (decisiones, restricciones, errores resueltos). No es un diario.
- `.agent-state/CURRENT_TASK.md`: estado de la tarea activa.
- `.agent-state/HANDOFF.md`: traspaso completo para que otro modelo continúe sin recorrer el historial.
- `.agent-state/QA_REPORT.md`: resultado de auditorías.
- `CONTEXT.md`: arquitectura y decisiones técnicas estables.
- Cada archivo tiene una responsabilidad delimitada; no repitas la misma información en todos.

**La compactación de la conversación no sustituye la memoria persistente.** Antes de compactar o cambiar de modelo, actualiza `CURRENT_TASK.md` y `HANDOFF.md`; después de compactar o cambiar, lee `HANDOFF.md` y verifica que coincida con el repositorio.

## Protocolo de transferencia
1. Detener nuevas tareas de implementación.
2. Inspeccionar el estado real del repositorio.
3. Actualizar `CURRENT_TASK.md` con objetivo, estado, archivos y próxima acción.
4. Actualizar `HANDOFF.md` con cambios, decisiones, pruebas, problemas y restricciones.
5. Registrar hallazgos en `QA_REPORT.md` si hubo auditoría.
6. Cambiar de agente/modelo.
7. Leer `HANDOFF.md` y `CURRENT_TASK.md`, verificar el repo y continuar desde la próxima acción.

## Comandos
Usa los scripts definidos en `package.json`; no asumas que todos existen.

- Instalar: `pnpm install`
- Desarrollo: `pnpm run dev`
- Lint: `pnpm run lint` (oxlint)
- Typecheck: `pnpm run typecheck`
- Tests unitarios: `pnpm test` (Vitest)
- Tests e2e: `pnpm run test:e2e` (Playwright: escritorio, móvil, tableta y tableta horizontal; compila y sirve en :4173 con la CSP de producción)
- Build: `pnpm run build`
- Blender (preparación del modelo): `E:\Blender\blender.exe -b --python scripts/blender/<script>.py -- <args>`

Si el proyecto usa pnpm o yarn, usa el comando equivalente definido por su lockfile y scripts. No generes ni mezcles lockfiles. En proyectos backend, los comandos de migración, seed y tests que existan en `package.json` (o Makefile/scripts equivalentes) aplican de la misma forma; no inventes comandos ni ejecutes migraciones contra producción sin aprobación.

## Reglas técnicas
- No inventes requisitos, contenido, credenciales, direcciones, teléfonos, políticas legales ni datos de analítica.
- No incluyas secretos en código, documentación, logs, commits ni archivos versionados. Usa `.env.example` con nombres de variables y valores ficticios/no secretos.
- Valida datos en el cliente para UX y en el servidor para seguridad. Nunca confíes solo en validación frontend.
- No uses `dangerouslySetInnerHTML` ni equivalentes salvo necesidad aprobada y sanitización adecuada.
- No expongas datos personales o registros ajenos; aplica mínimo privilegio y autorización del lado servidor.
- No uses claves privilegiadas de base de datos en el navegador. Las claves públicas solo son aceptables si el proveedor las diseña para cliente y las políticas de acceso están correctamente configuradas.
- No añadas enlaces, botones, formularios o controles visuales sin comportamiento funcional o una explicación explícita de que son placeholders.
- Mantén componentes pequeños, semánticos y reutilizables; evita abstracciones prematuras.
- No suprimas errores ni advertencias sin entender su causa.
- Mantén accesibilidad: teclado, foco visible, etiquetas, contraste, texto alternativo y semántica.
- Mantén el sitio responsive y evita regresiones en los breakpoints existentes.
- Las migraciones de base de datos deben ser pequeñas, reversibles y probadas en copia/staging; nunca destructivas sin backup confirmado y aprobación explícita.
- Los cambios en contratos de API pública o versionada, y cualquier cambio de esquema con datos reales, requieren confirmación previa.
- En backend, valida y autoriza en servidor siempre; el frontend es solo UX. Nunca confíes en datos que vienen del cliente.

## Git
Ramas con nombres estándar y descripción en español; commits en español (divergencia de la plantilla registrada en `MEMORY.md`).

- Ramas: `main` (estable, solo recibe merges al cierre), `develop` (integración) y ramas de tarea `feat/`, `fix/` o `doc/` seguidas de un nombre en español, en minúsculas y con guiones (p. ej. `feat/guardado-compartir`, `fix/cota-movil`).
- Commits: `tipo: descripción` con tipos `añadir`, `corregir`, `mejorar`, `diseñar`, `optimizar`, `documentar`, `probar`, `configurar`, `refactorizar`, `eliminar`. Pequeños, un cambio por commit, sin co-autorías automáticas.
- Merges a `develop` con `--no-ff`. Nunca se desarrolla sobre `main`.
- No hagas push, merge, release ni deploy sin autorización explícita. Cada fase del roadmap requiere aprobación antes de empezar.
- No reescribas historial compartido ni uses `git push --force` sin autorización expresa.
- No incluyas archivos `.env`, credenciales, datos reales de clientes ni artefactos generados innecesarios.

## Entrega
Al terminar, informa:
- Qué cambió y por qué.
- Comandos ejecutados y resultados.
- Qué quedó pendiente o requiere intervención humana.
- Riesgos conocidos y cómo verificar la funcionalidad.

## Nota sobre los archivos de esta plantilla
- Este `AGENTS.md` es el punto de entrada para agentes: el entorno de agentes lo carga automáticamente (el global y los de la raíz hacia el directorio de trabajo). Mantén aquí las reglas críticas; no dependas de que un agente lea otros archivos por iniciativa propia.
- `README.md` (si existe) es el manual para humanos: opcional y fuera de la cadena operativa. Nunca bloquees una tarea esperando a que un agente lo lea; referencia desde aquí los archivos que debe leer y para qué.
