# Rediseño de la interfaz

Fuentes del diseño. Son la referencia visual, no código para copiar a la aplicación.

- `lib.css`: tokens (`.th-light`, `.th-dark`), componentes y puntos de corte (900 px y 640 px).
- `<Pantalla>.dc.html`: marcado de cada pantalla. `Menus` y `Dialogs` reúnen las variantes del menú de usuario y los diálogos.
- `*Tablet`, `*Movil` y `*Panel*`: mismo marcado que la pantalla base. Solo cambian los enlaces, el tamaño y si el panel está abierto.
- `canvas.json`: tamaño de cada pantalla.

Los ficheros no se abren solos en el navegador, porque falta `support.js`. Léelos como plantillas: `{{ x }}` es un valor, `<sc-if>` una condición y `<sc-for>` una lista. El `<script>` final de cada fichero contiene los datos de ejemplo, los estados y el comportamiento.
