# UX.md: sistema visual e interfaz de OBJECT

> Copia de `UX_TEMPLATE` adaptada al proyecto. Stack y decisiones técnicas: `CONTEXT.md`. Verificación: `QUALITY_CHECKLIST.md`.

## 1. Dirección de arte

Mezcla aprobada en la Fase 2 de dos de las tres maquetas:
- **A «Patronaje»:** panel lateral fijo; la pieza elegida se marca como un patrón de corte (borde discontinuo) y el editor se une a ella con una **línea de cota**.
- **C «Muestrario»:** los materiales se eligen por su textura, en muestras grandes teñidas con el color actual de la pieza; en móvil, un cajón inferior con pestañas por pieza.

Lo memorable es la línea de cota. Todo lo demás es silencioso: sin sombras de tarjeta ni degradados de adorno, sin mayúsculas en etiquetas y sin numeración.

## 2. Tokens (`src/styles/index.css`, `@theme`)

| Token | Valor | Uso | Contraste sobre `mesa` |
|---|---|---|---|
| `mesa` | `#e4e6e3` | Fondo general (gris frío de mesa de corte) | — |
| `papel` | `#f3f4f2` | Superficies elevadas: editor y cajón | — |
| `tinta` | `#1b1d1f` | Texto principal | 13,5:1 |
| `tinta-suave` | `#454a50` | Texto secundario | 7,1:1 |
| `tinta-tenue` | `#5c6268` | Etiquetas de grupo y descripciones | 4,9:1 |
| `linea` | `#c3c7c2` | Divisores decorativos | — |
| `control` | `#777d78` | Bordes de controles | ≥3:1 |
| `cobalto` | `#2f45c8` | Único acento: selección, cota y foco | 6,0:1 |

- **Tipografía:** Schibsted Grotesk (interfaz) y Newsreader (nombre del modelo y título de la pieza). Ambas son variables y OFL, autoalojadas con `@fontsource-variable`.
- **Escala:** `etiqueta` 13 px, `cuerpo` 15 px y `titulo` 24 px.
- **Radio:** `pieza` de 2 px. Las muestras de color son círculos y las de material, cuadradas.
- **Monograma:** una «O» con una línea de corte discontinua interior en cobalto (`src/components/Monograma.tsx`, `public/favicon.svg`).
- **Nombre del modelo:** Zancada (propio, no se traduce).

## 3. Estructura

```
Escritorio (≥1024 px)
┌ OBJECT  Zancada ─────────── Deshacer Rehacer Restablecer  ES EN ┐
│ Base        │                                  ┌ Editor ───────┐  │
│  Suela   ●  │          zapatilla ·──────────────│ Pieza (serif) │  │
│ Cuerpo      │      ○ marcas de pieza            │ Material ▢▢▢▢ │  │
│ ┆Paneles┆ ● │                                   │ Color ●●●●●●  │  │
│ …           │                                   └───────────────┘  │
└─────────────┴──────────────────────────────────────────────────────┘

Móvil y tablet (<1024 px)
┌ ◎ Zancada     ↶ ↷ ⟲  ES EN ┐
│        zapatilla             │
├ Suela  Empeine [Paneles] …   ┤  ← pestañas con desplazamiento horizontal
│ Paneles laterales            │
│ Material ▢▢▢▢  Color ●●●●    │
└──────────────────────────────┘
```

## 4. Interacción

- La pieza se elige en la lista, en las pestañas (móvil) o en las marcas sobre la zapatilla; con `Esc` o el botón de cerrar se deselecciona.
- Al pasar el cursor por una pieza de la lista se resalta su marca, y al revés.
- Cada cambio de material o color es un paso deshacible. «Restablecer» también se puede deshacer.
- El resumen «Material, color» se anuncia con `aria-live`.
- **Movimiento:** solo responde a acciones del usuario. La línea de cota se traza en 360 ms al seleccionar, y la animación se desactiva con `prefers-reduced-motion`.

## 5. Accesibilidad

- Material y color son grupos de radio nativos (`fieldset` y `legend`) que se recorren con las flechas, con foco visible en cobalto.
- Las marcas sobre la imagen solo existen para el puntero (`tabIndex=-1`): duplican la lista, que es la navegación por teclado.
- El nombre de cada color es accesible (texto oculto y `title`), y el selector de color libre tiene etiqueta.

## 6. Visor 3D (Fase 3)

- La pieza se elige también con un clic sobre la malla. Un arrastre de más de 5 px gira la cámara y no selecciona.
- Al pasar el cursor, la pieza se aclara levemente (emisivo blanco 0,07), salvo si ya está seleccionada; así nunca falsea el color elegido y el cursor cambia a mano.
- La línea de cota sigue a la pieza al girar: apunta al punto de su superficie más orientado a la cámara y más cercano a su centro.
- La cámara se ajusta al aspecto del lienzo, de modo que en móvil vertical se aleja para que la zapatilla quepa.
- **Mientras carga o si falla WebGL** se muestra `public/provisional/zapatilla.webp` en gris, con el progreso o con un aviso. La configuración sigue funcionando desde la lista.

## 7. Motor de personalización (Fase 4)

- **Relieve por material:** cada material tiene su mapa propio (tafetán en la lona, celdas al tresbolillo en la malla, fibra en el ante, grano en el cuero, sarga en el cordón y cepillado en el metal), con su escala real. Al cambiar de material cambia el tacto visible, no solo el brillo.
- **Accesorios:** sección «Accesorios» al final del panel (en móvil, última pestaña del cajón), con un interruptor por accesorio y una línea que dice qué es.
  - *Cabos con herretes* (activo por defecto): extremos sueltos del cordón con punta de metal o acetato. Los cabos toman el color del cordón; los herretes son una pieza propia.
  - *Placa del talón* (inactivo por defecto): placa conformada al talón con el monograma O en relieve; metal, cuero o acetato.
- Al activar un accesorio se selecciona su pieza para editarla enseguida. Al desactivarlo, su pieza desaparece de la lista y, si estaba seleccionada, el editor se cierra. Ambas acciones se pueden deshacer.

## 8. Experiencia avanzada (Fase 5)

- **Vistas:** barra inferior del visor con 3/4, Exterior, Interior, Frente, Trasera y Arriba. La cámara vuela en 0,8 s rodeando la zapatilla (interpolación esférica, nunca la atraviesa). Cualquier gesto interrumpe el vuelo. Las vistas se declaran en la definición del producto.
- **Encuadre de pieza:** al elegir una pieza, la cámara se orienta hacia donde mira la pieza y se acerca según su tamaño y el del lienzo. Las piezas interiores (forro, plantilla) se miran desde arriba. Se desactiva con el interruptor «Encuadrar pieza» (se recuerda entre visitas).
- **Comparar:** mientras se mantiene pulsado «Comparar» (ratón, toque o Espacio/Intro), el visor muestra el diseño original y un aviso discontinuo en cobalto lo indica. En móvil, Comparar va arriba, junto al interruptor de encuadre.
- **Transiciones:** el color y el acabado cambian con una transición de ~0,3 s, también al comparar. Con movimiento reducido, cámara y materiales cambian al instante.
- El texto de ayuda sin pieza elegida sube a la esquina superior izquierda del visor para dejar sitio a la barra.

## 9. Guardado y compartición (Fase 6)

- **El enlace siempre está al día:** cada cambio actualiza la dirección (`?c=v1.…`, ~90 caracteres con varios cambios) sin crear entradas en el historial del navegador. Con el diseño original, la dirección queda limpia.
- **Compartir** (cabecera): en pantallas táctiles abre la hoja de compartir del sistema; en escritorio copia el enlace y lo confirma con un aviso. Si no se puede copiar, el aviso indica que el enlace está en la barra de direcciones.
- **Abrir un enlace:** carga el diseño y lo avisa. Si alguna opción ya no existe, se deja como en el original y el aviso lo dice; si el enlace está dañado, se muestra el original y se limpia la dirección.
- **Borrador:** el último diseño se recuerda en este navegador y se recupera al volver sin enlace.
- **Mis diseños** (cabecera): diálogo con el nombre del diseño, «Guardar este diseño» y la lista de guardados (franja de colores, fecha, Abrir y Eliminar). Abrir es un paso que se puede deshacer; Eliminar pide confirmación en la propia fila y lleva el foco a Cancelar. Máximo 50 diseños.
- El nombre del diseño viaja en el enlace: quien lo reciba lo verá.
- **Avisos:** aparecen arriba en el centro, se anuncian a lectores de pantalla y se cierran solos a los 5 s.
- En móvil, la cabecera muestra solo iconos con nombre accesible.

## 10. Resumen y exportación (Fase 7; sin cotización desde 2026-12-19)

- **Exportar** es la llamada principal: botón cobalto en la cabecera, siempre visible. OBJECT es una muestra del modelo: no hay cotización. En móvil el nombre del modelo cede su sitio (queda para lectores de pantalla).
- Abre «Exportar diseño», un diálogo con tres partes:
  - **Tu diseño:** piezas visibles agrupadas, con material y color, y los accesorios activos.
  - **Descargar imagen:** cuadrada 1080×1080 (redes), horizontal 1920×1080 (presentaciones) y ficha técnica 1240×1754 (imagen, lista de piezas y enlace completo al diseño). Se encuadra la zapatilla entera desde el ángulo actual, con supermuestreo ×2, sin resaltado ni comparación. Sin 3D, se explica que no se puede descargar.
  - **Descargar modelo 3D:** archivo GLB (ver §12).

## 11. Accesibilidad y dispositivos (Fase 8)

- **Visor con teclado:** el lienzo 3D es enfocable (Tab). Flechas: girar 15° en horizontal y 10° en vertical; + y −: acercar o alejar. Respeta los mismos límites que el ratón.
- **Ayuda del visor:** en pantallas táctiles dice «toca» y «pellizca»; con ratón, menciona las flechas.
- **Idioma:** los botones muestran «ES» y «EN» y se anuncian como «ES, Español» y «EN, English».
- **Interruptores:** foco visible en la propia pista.
- **Pantallas de 320 px:** la cabecera se compacta sin desplazamiento horizontal.
- **Tableta:** en vertical usa el cajón inferior; en horizontal, el panel lateral, con interacción táctil.

## 12. Archivos GLB (Fase 10)

- **Exportar:** «Exportar» → «Descargar modelo 3D» → «Archivo GLB». Una malla con nombre por pieza (los accesorios desactivados no se incluyen) y un material por pieza con el nombre «Pieza · Material color». Una nota avisa de que el relieve de los tejidos no viaja. Mientras el modelo carga, el botón dice «Cargando el modelo…» y está desactivado.
- **Abrir:** «Mis diseños» → «Abrir archivo GLB», o soltar el archivo sobre el visor (un recuadro discontinuo cobalto lo indica). Un GLB exportado desde OBJECT se aplica como un paso deshacible; cualquier otro abre «Preparar modelo». Cada error tiene su aviso: no es un GLB, dañado, más de 25 MB, compresión Draco o KTX2, extensión no compatible.
- **Preparar modelo:** nombre del modelo y una fila por malla con su color original, nombre de pieza, grupo (con sugerencias de los ya escritos) y casilla «Editable». Las piezas no editables conservan su aspecto. Si solo hay una malla se explica cómo separarla. Se avisa de que el modelo solo vive en este navegador.
- **Con un modelo propio abierto:** el título de la pestaña, la etiqueta del visor y las ayudas hablan de «el modelo»; no se muestra la imagen fija de la zapatilla ni la atribución de Meshy. «Compartir» explica que hay que descargar el GLB. Al recargar la página sigue abierto, con su diseño (Fase 13). Para volver a Zancada: «Ver galería» → Zancada → «Abrir».

## 13. Editar un modelo propio (Fase 11)

- **Entrada:** «Editar modelo» en la barra superior (desde 640 px) y en «Mis diseños» (todos los tamaños). Solo aparece con un modelo propio abierto.
- **Diálogo:** el mismo formulario de «Preparar modelo» sin la columna «Editable»: nombre del modelo y, por pieza, su color, nombre y grupo. «Guardar cambios» aplica; «Cancelar», la X o Escape descartan.
- **Errores:** modelo sin nombre, pieza sin nombre o dos piezas con el mismo nombre; el aviso dice cuál y el campo se marca.
- **Efecto:** cambian el título, el panel, la etiqueta del visor y los nombres del GLB exportado; los colores, materiales, el historial y la selección se conservan. Para que «Mis diseños» recuerde los nombres nuevos hay que guardar el diseño.

## 14. Cuenta (Fase 12)

- **Entrada:** «Mis diseños» → «Iniciar sesión» (o «Mi cuenta» con sesión), en todos los tamaños; desde 640 px también el icono de persona de la barra superior. Sin Supabase configurado no aparece nada de esto.
- **Diálogo «Cuenta»:** pestañas «Entrar» y «Crear cuenta» (flechas izquierda y derecha para cambiar), correo y contraseña. Al crear la cuenta se explica qué se guarda y por qué, y se pide abrir el enlace del correo; volver por ese enlace inicia la sesión. «¿Olvidaste la contraseña?» envía un enlace; abrirlo muestra «Nueva contraseña».
- **Errores:** correo con forma incorrecta, contraseña vacía o débil (8 caracteres o más, con letras y números), credenciales incorrectas (se vacía la contraseña), correo sin confirmar, demasiados intentos y sin conexión. Cada uno con un texto que dice qué hacer.
- **Con sesión:** «Mis diseños» dice «Se guardan en tu cuenta, correo» y lista los de la cuenta; al salir vuelven los del navegador. «Ver galería» y «Cerrar sesión».
- **Compartir un modelo propio:** con sesión, «Compartir» guarda el modelo en la cuenta y copia un enlace `?s=`; quien lo abre ve el modelo sin cuenta. Sin sesión, el aviso invita a iniciarla. Un enlace borrado o inexistente lo explica y deja la demo.

## 15. Galería del perfil (Fase 13)

- **Entrada:** «Ver galería» en «Mis diseños» y en «Cuenta». Abre `/galeria` en una pestaña nueva; el configurador sigue abierto en la suya.
- **Cabecera:** monograma (vuelve al configurador) e idioma. Título «Galería» y, con sesión, «Diseños de la cuenta: correo» y «Cerrar sesión»; sin sesión, «Diseños guardados en este navegador» y cómo entrar.
- **Tarjetas:** Zancada siempre primero (foto de la zapatilla, sin eliminar); luego los diseños, con el muestrario de sus colores, nombre y fecha. Los modelos importados llevan «Modelo propio».
- **Acciones:** «Abrir» lleva el diseño al configurador en esa pestaña (`/?d=id`; Zancada con `/?modelo=zancada`, que además sustituye al modelo propio guardado). «Eliminar» borra al momento.
- **Recarga:** el modelo propio abierto (archivo, piezas y diseño) se guarda en el navegador y se recupera al recargar. Un enlace (`?c=`, `?s=`, `?d=`) manda sobre lo guardado.
- **Pestaña del navegador:** «OBJECT · nombre del modelo».
