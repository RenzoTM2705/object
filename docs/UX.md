# UX_TEMPLATE.md — Plantilla opcional de diseño y estructura de página

> Plantilla maestra opcional. Se copia a `docs/UX.md` solo en proyectos donde el diseño visual y la estructura de página importen de verdad. No duplica `CONTEXT.md` (stack/decisiones), `QUALITY_CHECKLIST.md` (verificación) ni la sección de marca de `PROJECT_BRIEF.md`.
>
> Regla antes de empezar: **la estructura nace del contenido y de la intención del usuario, no de una receta decorativa**. Si un punto no aplica al proyecto, se omite o se marca N/A con motivo. Nunca se inventan productos, precios, reseñas ni claims.

## 1. Sistema visual (decidir una vez y reutilizar)

- **Tipografía:** una sola familia; jerarquía por peso y tamaño, sin mezclar estilos ni cursivas decorativas.
- **Color:** paleta poco saturada que apoye al contenido; un acento para la acción principal. No saturar para "llamar la atención".
- **Espaciado y grid:** márgenes uniformes y ejes compartidos; agrupar por proximidad lo que pertenece junto y separar lo que no.
- **Iconos:** un único estilo y peso en todo el proyecto; mismo tratamiento para iconos de beneficios y de interfaz.
- **Bordes y superficies:** consistencia de radio (si un elemento va dentro de otro, el radio interior debe ser menor que el exterior en aproximadamente el padding); divisores suaves mejor que bloques pesados.
- **Números:** tabular nums para precios, cantidades y tablas, para que se alineen al cambiar de valor.
- **Imagen:** el producto o contenido principal es el foco, sobre fondo limpio; evitar fotos saturadas de elementos irrelevantes; mismos encuadre y estilo en todo el catálogo.
- **Iconos sobre imagen:** si la imagen puede ser clara u oscura, usar contenedor de fondo sutil o contorno que garantice contraste.

## 2. Jerarquía y texto

- Titular específico y legible: ajustar tamaño y peso sin caer en un estilo agresivo.
- Interlineado cómodo y contraste suficiente en párrafos (objetivo WCAG 2.2 AA).
- Reducir etiquetas redundantes: si el contexto ya dice "precio", el número habla por sí solo.
- Nada de palabras en cursiva al azar ni adornos que no comuniquen información.

## 3. Estructura de página

1. Definir primero el propósito de la página y la acción principal (CTA); después decidir secciones y orden por intención del usuario.
2. Un H1 claro por página y una jerarquía H2/H3 lógica; nada de secciones que no aporten al propósito.
3. CTA principal siempre visible y enfatizado; los CTA secundarios no compiten con él.
4. Estados definidos para cada bloque: carga, vacío, error, éxito (ver `QUALITY_CHECKLIST.md`).
5. Revisar el resultado en móvil, tablet y escritorio: la jerarquía debe sobrevivir al responsive.

## 4. Patrón opcional: ficha de producto (ecommerce)

Aplicar solo si el proyecto vende productos y haya datos reales que lo justifiquen:

- Valoración/reviews cerca del título para dar confianza pronto; **nunca reseñas inventadas**.
- Cantidad separada del nombre del producto (especialmente si hay pesos o variantes).
- Selector de cantidad y botón de compra juntos; mostrar el precio total en el propio botón para reducir incertidumbre.
- Cantidades predefinidas solo con **datos reales de compra**; mantener el selector manual como alternativa.
- Barra de compra fija al desplazarse, o tarjeta de detalles que se desliza manteniendo la imagen y el título visibles: elegir **una** de las dos, no ambas.
- Insignias de descuento simples y escaneables; eliminar las que no aporten información real.

## 5. Movimiento (reglas cortas)

- Animar solo si aporta feedback, dirección o continuidad; decorar con movimiento es ruido.
- Duraciones cortas y coherentes entre componentes; sin rebotes en interfaz cotidiana.
- Respetar `prefers-reduced-motion` y no animar mientras el usuario está interactuando.
- Animaciones de scroll (pin/scrub, secuencias, 3D, scrollytelling) solo si el proyecto lo pide explícitamente; por defecto, fuera.

## 6. Principios de interacción (resumen, no reglas rígidas)

- Objetivos táctiles amplios (especialmente en móvil).
- Pocas opciones por pantalla; agrupar decisiones en pasos.
- Usar patrones familiares antes que soluciones nuevas: el usuario no debe aprender la interfaz.
- Respuesta rápida y feedback visible: si algo tarda, mostrar estado.

## 7. Qué NO copiar aquí

- Listas de animación clásica (squash, staging, follow-through...): solo para animación de personajes/ilustración, no para UI normal.
- Valores exactos de ms, escalas, staggers o curvas importados de otro proyecto: se ajustan al sistema real del proyecto.
- Duplicar reglas de accesibilidad, seguridad o legal: esas viven en sus propios checklists.
