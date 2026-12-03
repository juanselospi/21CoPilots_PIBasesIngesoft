# Manual de usuario: Reportes

Este manual explica cómo usar la pantalla «Reportes» del panel de DC Hobbies: cómo entrar, qué pregunta responde cada reporte, cómo filtrarlo, cómo leer la tabla y el gráfico, y cómo bajarlo a CSV o a Excel.

Las capturas son de la tienda con datos de prueba de septiembre a diciembre de 2026. Los nombres, los correos y los montos que se ven en ellas son de ejemplo.

## 1. Cómo entrar

1. Inicie sesión con su cuenta de administrador o de empleado. Al entrar, el sistema lo lleva al panel.
2. En la barra de arriba, haga clic en **Reportes**.
3. A la izquierda está la lista de reportes. Haga clic en el que quiera ver.

Si ya está en la tienda con su sesión iniciada, el botón **Panel** de la parte de arriba lo lleva al panel.

Solo las cuentas de la tienda ven los reportes. Un cliente no puede abrirlos, aunque tenga la dirección de la página.

![Pantalla de Reportes con la lista a la izquierda, los filtros, el gráfico y la tabla](evidencias/reportes/1-ventas-por-cliente/6-resultado-noviembre.png)

## 2. Cómo se usa cualquier reporte

Todos los reportes funcionan igual.

### Elegir el período

Arriba de cada reporte están los campos **Desde** y **Hasta**. El período es obligatorio y se cuentan los dos días, el inicial y el final. Al abrir un reporte, el período es el mes en curso, del día 1 hasta hoy.

Para cambiar una fecha, haga clic en el campo y elija el día en el calendario. Las flechas `‹ ›` cambian de mes y `« »` cambian de año. **Hoy** pone la fecha de hoy.

![Calendario abierto en el campo Desde](evidencias/reportes/1-ventas-por-cliente/1-filtros-calendario.png)

Si cambia de reporte, el período se mantiene. Así puede comparar varios reportes del mismo mes sin escribir las fechas otra vez.

### Usar los filtros

Al lado de las fechas están los filtros de ese reporte. Todos son opcionales:

| Filtro | Qué escribir o elegir |
|---|---|
| Familia | Una familia de la lista. «Todas las familias» quita el filtro |
| Producto | El código del producto, como `LEG-001` |
| Cliente | El correo del cliente, como `ana@correo.com` |
| Usuario | El correo de la persona del personal que hizo el cambio |
| Top | Cuántas filas quiere ver, de 1 a 100. Vacío muestra todas |
| Agrupar | Por día, por semana o por mes |
| Canal | `web`, `whatsapp`, `facebook`, `telefono` o `presencial`, en minúscula y sin tilde |

Después de elegir las fechas y los filtros, presione **Ver reporte**. El reporte no se actualiza solo mientras escribe.

**Limpiar filtros** quita todos los filtros y deja el período.

Si algo no está bien escrito, el campo se marca en rojo con un mensaje que dice qué corregir, por ejemplo «El Top tiene que ser un número entero de 1 a 100».

![Mensaje de error debajo del campo Top](evidencias/reportes/1-ventas-por-cliente/2-filtro-invalido.png)

### Qué se ve en el resultado

De arriba hacia abajo:

1. **El resumen:** el período, cuántas filas tiene el reporte y la moneda. Todos los montos están en dólares.
2. **Los botones para exportar** (sección 3).
3. **Las tarjetas de totales**, en los reportes que tienen un dato general, como la cantidad de clientes.
4. **El gráfico**, en los reportes que llevan uno. Si hay muchas filas, el gráfico muestra las 10 primeras y dice abajo «Se muestran los primeros 10 de N». La tabla siempre las muestra todas.
5. **La tabla**, con el **Total general** en la última fila.

Cuando no hay datos para el período o los filtros que eligió, el reporte no da error. Muestra un mensaje como «No hay ventas entre el 01/01/2026 y el 31/01/2026». Pruebe con otro período o quite algún filtro.

![Mensaje de un reporte sin datos](evidencias/reportes/1-ventas-por-cliente/8-sin-datos.png)

En las tablas, una raya «—» quiere decir que no hay dato. Por ejemplo, la variación del primer mes no tiene con qué compararse.

**Consejo:** la dirección de la página guarda el reporte y los filtros. Puede guardarla en los favoritos del navegador para volver al mismo reporte después, o mandársela a otra persona del personal.

### Qué cuenta como venta

Para leer bien los reportes de ventas:

- **Cuentan los pedidos que no están cancelados**, de todos los canales: tienda en línea, WhatsApp, Facebook, teléfono y presencial.
- **Los montos son sin impuesto**, porque eso es lo que vende la tienda.
- **Cada venta se cuenta como era el día en que se hizo.** Si después cambia el precio, el costo, el margen o la familia de un producto, o lo elimina, los reportes de meses pasados no cambian.
- **El pedido cuenta en la fecha en que se hizo**, no en la fecha en que se entregó.

Por eso, para un mismo período, el total de ventas es igual en los reportes de ventas por cliente, por familia, de margen, por período y en la matriz.

## 3. Cómo exportar

Arriba a la derecha de cada reporte están los botones **Exportar CSV** y **Exportar Excel**. El archivo se descarga en la carpeta de descargas del navegador.

- **Exportar Excel** (`.xlsx`): para abrirlo en Excel o en Google Sheets. Es la opción recomendada.
- **Exportar CSV** (`.csv`): un archivo de texto para pasar los datos a otro programa. Los decimales van con punto.

Los dos archivos traen **lo mismo que la pantalla**: las mismas filas, en el mismo orden, con el total general. Arriba llevan el nombre del reporte, el período, los filtros que usó y la fecha y hora en que se generaron. Los montos se guardan como números, así se pueden sumar o graficar en Excel.

Antes de exportar, presione **Ver reporte** para que lo que ve sea lo que se descarga.

El nombre del archivo dice el reporte y el período, por ejemplo `ventas-por-cliente_2026-11-01_2026-11-30.xlsx`.

Si el Excel no se descarga, sale el mensaje «No se pudo preparar el archivo de Excel». Revise su conexión a internet y presione el botón de nuevo.

## 4. Los reportes

| Reporte | Pregunta que responde | Gráfico |
|---|---|---|
| [Ventas por cliente](#41-ventas-por-cliente) | ¿Quiénes compran más y con qué frecuencia? | Barras horizontales |
| [Ventas por familia](#42-ventas-por-familia) | ¿Cómo se reparten las ventas entre las familias? | Pastel |
| [Margen por familia y por producto](#43-margen-por-familia-y-por-producto) | ¿Cuánto se gana de verdad en cada familia y producto? | Barras agrupadas |
| [Ventas por período](#44-ventas-por-período) | ¿Las ventas suben o bajan con el tiempo? | Líneas |
| [Productos más vendidos](#45-productos-más-vendidos) | ¿Qué productos se venden más? | Barras horizontales |
| [Productos sin ventas](#46-productos-sin-ventas) | ¿Qué productos no se están vendiendo? | - |
| [Matriz cliente × familia](#47-matriz-cliente--familia) | ¿Qué compra cada cliente? | - |
| [Pedidos por estado](#48-pedidos-por-estado) | ¿Cuántos pedidos hay en cada etapa y cuánto tardan? | Barras |
| [Bitácora de modificaciones de pedidos](#49-bitácora-de-modificaciones-de-pedidos) | ¿Quién cambió un pedido y qué cambió? | - |

### 4.1 Ventas por cliente

**Para qué sirve:** ver quiénes son sus mejores clientes y cada cuánto compran.

**Filtros:** cliente (correo) y Top. Con Top 5 ve solo los 5 clientes que más compraron.

| Columna | Qué quiere decir |
|---|---|
| Nombre y correo del cliente | Quién compró. «Venta sin cuenta» junta las ventas que el personal registró en el panel para personas sin cuenta en la tienda |
| Cantidad de pedidos | Cuántos pedidos hizo en el período |
| Monto total | Lo que compró en el período |
| Ticket promedio | Lo que gasta en promedio por pedido: monto total entre cantidad de pedidos |
| Última compra | Fecha y hora de su último pedido del período |

Los clientes van de mayor a menor monto. La tarjeta **Clientes** dice cuántos compraron en el período. El gráfico muestra el monto de los 10 primeros, o de los del Top.

Con Top, el **Total general** sigue siendo el de todos los clientes del período, no solo el de los que se muestran. Así coincide con los otros reportes.

![Top 5 de clientes con su gráfico](evidencias/reportes/1-ventas-por-cliente/4-resultado-top-5.png)

### 4.2 Ventas por familia

**Para qué sirve:** ver qué familias venden más y qué parte del total aporta cada una.

**Filtros:** familia.

| Columna | Qué quiere decir |
|---|---|
| Familia | La familia del producto el día de la venta |
| Unidades vendidas | Cuántas unidades se vendieron |
| Monto vendido | Cuánto se vendió |
| Participación | Qué porcentaje del total del período es esa familia. Entre todas suman 100 % |

El pastel muestra la participación de cada familia. Si hay muchas, las más pequeñas se juntan en una porción «Otros».

**Ver una familia por producto:** haga clic en el nombre de una familia en la tabla. El reporte muestra los productos de esa familia, con la participación de cada uno dentro de ella. La tarjeta de arriba dice qué parte de las ventas del período fue esa familia. Para volver, haga clic en **Todas las familias**.

![Ventas por familia con el gráfico de pastel](evidencias/reportes/2-ventas-por-familia/1-resultado.png)

![Una familia abierta por producto](evidencias/reportes/2-ventas-por-familia/3-familia-abierta-por-producto.png)

### 4.3 Margen por familia y por producto

**Para qué sirve:** saber cuánto se gana de verdad en cada familia y compararlo con el margen que se configuró.

**Filtros:** familia y producto (código).

| Columna | Qué quiere decir |
|---|---|
| Venta | Lo que se vendió, sin impuesto |
| Costo | Lo que costaron esos productos |
| Utilidad | Venta menos costo |
| Margen obtenido | La utilidad como porcentaje del costo |
| Margen configurado | El margen que tenía la familia el día de la venta |
| Diferencia | Margen obtenido menos configurado |

**Cómo leer la diferencia:** cerca de 0 % quiere decir que se vendió al precio planeado. Si es negativa, se ganó menos de lo planeado, por ejemplo por descuentos o por productos con un precio más bajo que el de la familia. Si es positiva, se ganó más.

En el gráfico, cada familia tiene dos barras: la azul es el margen obtenido y la naranja el configurado. Si la azul es más baja, esa familia está dejando menos de lo esperado.

Como en ventas por familia, haga clic en una familia para verla por producto y en **Todas las familias** para volver.

![Margen por familia con las barras del margen obtenido y el configurado](evidencias/reportes/3-margen-por-familia/1-resultado.png)

### 4.4 Ventas por período

**Para qué sirve:** ver si las ventas suben o bajan con el tiempo.

**Filtros:** agrupar (por día, por semana o por mes), familia y canal.

| Columna | Qué quiere decir |
|---|---|
| Período | El día, la semana (por el día en que empieza) o el mes |
| Monto vendido | Lo que se vendió en ese período |
| Cantidad de pedidos | Cuántos pedidos se hicieron |
| Variación | Cuánto subió o bajó respecto al período anterior, en porcentaje |

Una variación de 20 % quiere decir que se vendió un 20 % más que en el período anterior. Si es negativa, se vendió menos. La variación dice «—» cuando el período anterior no tuvo ventas, porque no hay con qué comparar.

El gráfico de líneas muestra la evolución del monto. Para ver una tendencia de varios meses, elija un período largo y agrupe por mes.

Para el filtro de canal, escriba uno de estos: `web`, `whatsapp`, `facebook`, `telefono` o `presencial`. Si escribe otro, el reporte muestra un error. Presione **Limpiar filtros** para quitarlo.

![Ventas de septiembre a noviembre agrupadas por mes](evidencias/reportes/4-ventas-por-periodo/5-resultado-por-mes.png)

### 4.5 Productos más vendidos

**Para qué sirve:** saber qué productos se venden más, para no quedarse sin ellos.

**Filtros:** familia y Top. Sin Top muestra los 10 primeros.

El reporte junta dos listas en una sola tabla: los 10 más vendidos por **unidades** y los 10 más vendidos por **monto**. Por eso puede tener más de 10 filas: un producto barato puede estar entre los que más unidades venden y no entre los que más dinero dejan, y al revés.

| Columna | Qué quiere decir |
|---|---|
| Producto, SKU y familia | Qué producto es |
| Unidades vendidas y monto vendido | Cuánto se vendió en el período |
| Lugar por unidades | Su puesto en la lista por unidades (1 es el que más vendió) |
| Lugar por monto | Su puesto en la lista por monto |

El gráfico muestra los 10 más vendidos por unidades.

![Productos más vendidos con el gráfico de barras](evidencias/reportes/6-productos-mas-vendidos-y-sin-ventas/1-mas-vendidos.png)

### 4.6 Productos sin ventas

**Para qué sirve:** encontrar los productos que no se mueven, para decidir si ponerlos en oferta o dejar de comprarlos.

**Filtros:** familia.

Muestra los productos activos que **no se vendieron en el período**. Para ver los que no se venden «en los últimos 30 días», ponga en **Hasta** la fecha de hoy y en **Desde** la de hace 30 días.

| Columna | Qué quiere decir |
|---|---|
| Producto, SKU y familia | Qué producto es |
| Existencias | Cuántas unidades hay en el inventario |
| Última venta | Cuándo se vendió por última vez. «—» quiere decir que nunca se ha vendido |
| Días sin vender | Días desde la última venta hasta el final del período |

Los que llevan más tiempo sin venderse van primero. Si todos los productos se vendieron, el reporte lo dice con un mensaje.

![Productos sin ventas en los últimos 30 días](evidencias/reportes/6-productos-mas-vendidos-y-sin-ventas/4-sin-ventas-ultimos-30-dias.png)

### 4.7 Matriz cliente × familia

**Para qué sirve:** ver qué familias compra cada cliente, por ejemplo para ofrecerle novedades de lo que le gusta.

**Filtros:** cliente (correo) y familia.

Cada fila es un cliente y cada columna una familia. Cada celda es lo que ese cliente compró en esa familia. $0,00 quiere decir que no compró nada de esa familia. La última columna es el total de cada cliente y la última fila, el total de cada familia.

Si hay muchas familias, la tabla se desliza hacia los lados. El nombre del cliente se queda fijo a la izquierda para no perder la fila.

Esta tabla no lleva gráfico. Los totales de cada cliente son los mismos de ventas por cliente, y los de cada familia, los mismos de ventas por familia.

![Matriz de clientes por familias](evidencias/reportes/5-matriz-cliente-familia/1-resultado.png)

### 4.8 Pedidos por estado

**Para qué sirve:** ver cuántos pedidos están en cada etapa y cuánto tarda la tienda en procesarlos, enviarlos y entregarlos.

**Filtros:** solo el período. Cuenta los pedidos **hechos** en el período, según el estado en que están hoy.

| Columna | Qué quiere decir |
|---|---|
| Estado | Colocado, procesado, en tránsito, entregado, en disputa o cancelado |
| Cantidad de pedidos | Cuántos pedidos del período están en ese estado |
| Pedidos pagados | Cuántos de ellos ya están pagados |
| Monto total | Lo que suman esos pedidos, con impuesto y envío: lo que paga el cliente |
| Horas promedio desde el estado anterior | Cuánto tardaron en promedio en pasar del estado anterior a este |

Por ejemplo, si en «En tránsito» dice 19,7, los pedidos tardaron en promedio 19,7 horas desde que se procesaron hasta que salieron. Es la forma de ver cuál etapa está tardando más.

Este reporte **sí cuenta los pedidos cancelados** y sus montos llevan impuesto y envío. Por eso su monto total es mayor que el de los reportes de ventas.

![Pedidos por estado con el gráfico de barras](evidencias/reportes/8-pedidos-por-estado/1-resultado.png)

### 4.9 Bitácora de modificaciones de pedidos

**Para qué sirve:** controlar los cambios que el personal hace a los pedidos: quién cambió qué, cuándo y cómo estaba antes.

**Filtros:** usuario (correo de la persona del personal).

| Columna | Qué quiere decir |
|---|---|
| Fecha | Cuándo se hizo el cambio |
| Número de pedido y correo del cliente | Qué pedido se cambió y de quién es |
| Usuario y correo del usuario | Quién hizo el cambio |
| Cambio | Qué tipo de cambio fue: una línea del pedido, el estado o la cancelación |
| Valor anterior y valor nuevo | Cómo estaba antes y cómo quedó, por ejemplo «Cantidad: 4» y «Cantidad: 3» |

Las tarjetas de arriba dicen cuántos cambios hubo, cuántos pedidos se modificaron y cuántas personas los hicieron. Si la tabla no cabe en la pantalla, deslícela hacia la derecha para ver el valor nuevo.

![Cambios hechos por un empleado](evidencias/reportes/10-bitacora-de-pedidos/3-resultado-filtro-empleado.png)

## 5. Problemas frecuentes

| Qué pasa | Qué hacer |
|---|---|
| «No hay datos para mostrar» | No hubo ventas o pedidos en ese período con esos filtros. Amplíe las fechas o presione **Limpiar filtros** |
| El reporte muestra un error y el botón **Reintentar** | Revise que los filtros estén bien escritos, sobre todo el canal. Si el error sigue, revise su conexión y presione **Reintentar** |
| Un cliente o un producto no aparece al filtrar | El cliente se busca por su correo completo y el producto por su código. Revise que estén bien escritos |
| Lo que bajé no es lo que veo | Presione **Ver reporte** antes de exportar. El archivo sale de lo que está en pantalla |
| Las cifras de dos reportes no coinciden | Revise que tengan el mismo período y los mismos filtros. Pedidos por estado incluye los cancelados, el impuesto y el envío; los reportes de ventas no |
| El CSV se ve desordenado en Excel | Use **Exportar Excel**. El CSV es para pasar los datos a otros programas |
