# Mayoreo de IMPRETAM

El taller revisa el historial de compras pagadas de cada cliente. Alcanzar los requisitos permite solicitar la revisión. Solo una aprobación del taller da acceso a los precios de mayoreo.

## Cotizar una compra o empezar a revender

En [Mayoreo](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#mayoreo) el cliente puede cotizar su primer pedido o solicitar una cuenta. El formulario prepara una vista previa. El envío ocurre cuando el cliente confirma en WhatsApp. La página pública no crea cuentas ni modifica el historial.

En [Paquetes de reventa](https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/#mayoreo/reventa) se ofrecen tres puntos de partida editables.

| Paquete | Surtido propuesto | Presupuesto de referencia |
| --- | --- | ---: |
| Primeras ventas | 4 llaveros impresos de cada diseño, 12 en total | $1,000 MXN |
| Tienda maker | 2 bobinas de cada uno de los 4 colores de PLA Pro | $3,000 MXN |
| Surtido mixto | 30 llaveros impresos y 10 bobinas de PLA Pro | $6,000 MXN |

Los montos son presupuestos sugeridos. El taller confirma precio, disponibilidad y envío. El presupuesto elegido no cambia los precios del catálogo, concede descuentos ni acredita una venta. El cliente puede ajustar cantidades y presupuesto antes de cotizar. Para conservar esa información en el mensaje debe usar **Cotizar mi paquete**. El carrito solo guarda productos y cantidades y los suma a las líneas existentes. Se excluyen los archivos digitales.

Para cambiar los paquetes de partida, edita `packs` en `web/src/shop/reseller-packs.js` y actualiza las pruebas de composición en `web/tests/reseller.test.mjs`. Los precios de cada producto se siguen administrando por separado. Si falta algún precio, se solicita cotización para el conjunto. El taller debe validar las existencias y las condiciones de reventa antes de confirmar el pedido.

## Cómo identificar al cliente

1. El cliente abre la sección [Mayoreo de la tienda local](http://127.0.0.1:5173/#mayoreo) en el mismo navegador donde comprará. Si la tienda usa otra dirección, añade `#mayoreo` a esa dirección.
2. Copia el identificador de cliente que aparece allí y lo comunica en privado al taller. Nunca se deben compartir las cookies del navegador.
3. El administrador comprueba que el cliente sea el titular de las compras, abre **Administrar IMPRETAM.cmd** con doble clic y entra en **Mayoreo**. Pega el identificador y consulta su historial antes de registrar una venta.

La tienda local usa un identificador de 64 caracteres derivado de la sesión. Si la cookie caduca o se elimina, el cliente puede perder acceso antes de que venza su aprobación. Utilizar otro navegador o cambiar de equipo también puede crear una cuenta diferente. En esos casos el taller debe volver a verificar la titularidad antes de corregir la cuenta de las ventas. El identificador permite localizar la cuenta en el panel y por sí solo no permite iniciar sesión. Con un proveedor de identidad, la cuenta corresponde al identificador autenticado que proporciona el servidor.

## Registrar y corregir compras

Registra únicamente ventas pagadas y comprobadas contra los comprobantes del taller. Los carritos, las cotizaciones y los pedidos de demostración no cuentan.

| Campo | Qué registrar |
| --- | --- |
| Folio | Referencia única del comprobante, con la serie si existe. Usa letras, números, guion, punto, barra o guion bajo. |
| Fecha | Día de la venta según la hora de Ciudad de México. |
| SKU | Código del producto que tiene precio de mayoreo vigente. |
| Cantidad | Total de piezas de ese SKU en el folio. |
| Neto | Importe total pagado por esas piezas en MXN después de descuentos y devoluciones. Excluye envío y otros productos. |

Solo cuentan las piezas físicas con tarifa de mayoreo vigente. Los archivos STL digitales no suman piezas ni importes para esta evaluación.

Agrupa las piezas del mismo SKU en una sola línea por folio. Para varios productos, registra una línea por SKU con el mismo folio, fecha y cliente. Si una factura de $3,000 corresponde a dos productos de $1,000 y $2,000, registra esos dos importes. Repetir el total de la factura en ambas líneas duplicaría el avance.

En caso de error o reembolso, anula la línea afectada. Si queda una compra parcial, vuelve a registrar únicamente las piezas y el neto que se conservaron. Para corregir la cuenta o fecha de un folio completo, anula primero todas sus líneas. Las líneas anuladas quedan en el historial y se excluyen del cálculo.

## Evaluar y autorizar

Se requiere cumplir una de estas dos condiciones en el mismo periodo.

| Periodo móvil, incluido hoy | Neto mínimo | Piezas mínimas |
| --- | ---: | ---: |
| Últimos 30 días | $3,000 MXN | 6 |
| Últimos 365 días | $36,000 MXN | 6 |

El criterio anual equivale a $3,000 mensuales de promedio. Tres artículos de $1,000 en el mes suman $3,000 y todavía faltan tres piezas para la vía mensual. En cambio, seis artículos elegibles que sumen $36,000 dentro de los últimos 365 días permiten revisión por la vía anual aunque el último mes no haya compras.

El mínimo de seis piezas y la vigencia de 90 días son valores iniciales de la política del taller, definidos en `server/wholesale.mjs`. El mínimo que tenga cada SKU para aplicar su precio en un pedido es independiente del historial.

1. Revisa los comprobantes, la cantidad de piezas y el tipo de productos adquiridos. Si la cuenta cumple y la revisión es favorable, selecciona **Aprobar**.
2. La autorización dura hasta 90 días desde la aprobación. Cada consulta vuelve a evaluar las ventas y los SKU participantes. Si una anulación, el paso de los días o un cambio de catálogo deja al cliente por debajo del requisito, pierde el acceso mientras no califique. Puede recuperarlo dentro de la misma vigencia si vuelve a cumplir.
3. Usa **Revocar** para cancelar la autorización aunque siga cumpliendo. Una revocación o el vencimiento exige una nueva aprobación manual.

## Datos y comprobación

Los registros y decisiones se guardan en la base SQLite de la tienda. El respaldo de código en Git no incluye la base de clientes. Mantén una copia privada de la base y del catálogo de precios al trasladar la tienda.

El cliente solo consulta el avance agregado de su propia cuenta. El panel privado tiene acceso a los folios y acciones de administración. El servidor debe comprobar la sesión y el estado vigente antes de entregar tarifas de mayoreo. La página estática por sí sola carece de esta base de datos.

Ejecuta `node web/tests/wholesale.test.mjs` desde la raíz del proyecto para comprobar el registro, los cortes de fecha, el aislamiento de cuentas, las anulaciones, la aprobación y la revocación. La prueba usa una base temporal en memoria.
