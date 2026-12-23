# Operación de IMPRETAM

## Despliegue con Cloudflare

Esta versión requiere un servidor Node 24 con disco persistente y una sola instancia de escritura SQLite. El sitio estático de GitHub Pages ofrece herramientas y cotizaciones. Para usar el [panel](docs/panel-admin.md) y sincronizar las cuentas de cliente, despliega la tienda con servidor. No expongas la carpeta del repositorio como directorio público.

1. Prepara una copia de seguridad de SQLite antes de actualizar. En un entorno de prueba, ejecuta `npm ci`, `npm run build:origin` y `node server/start.mjs`. La base aplica las migraciones de drizzle al iniciar. Define IMPRETAM_DB fuera del árbol público. Conserva web/dist durante la ejecución y despliega nuevas compilaciones de forma atómica.
2. Usa un túnel de Cloudflare al servicio en 127.0.0.1:3000. Conserva el Host público y HTTPS. Impide el acceso directo al origen. El servidor integrado de Vite es para desarrollo.
3. Crea una aplicación web de Cloudflare Access que cubra tanto /panel como todos sus descendientes. Permite solo al personal autorizado y exige segundo factor en el proveedor de identidad. Comprueba las dos rutas en una ventana privada. Configura estas variables en el proceso Node y reinicia. Los ejemplos no son cuentas reales.

```sh
ACCESS_TEAM=equipo
ACCESS_AUD=identificador-de-la-aplicacion
OFFICE_ORIGIN=https://taller.example.com
OFFICE_USERS='{"direccion@example.com":"admin","almacen@example.com":"inventory","compras@example.com":"costs","ventas@example.com":"sales","marketing@example.com":"promos"}'
```

ACCESS_TEAM es el prefijo de equipo.cloudflareaccess.com. OFFICE_ORIGIN no lleva barra final. Usa correos en minúsculas. Para retirar acceso, revoca la sesión en Access, elimina la entrada del mapa y reinicia. Nunca uses variables VITE_ para esta configuración. El servidor verifica firma, emisor, audiencia y caducidad del JWT antes de consultar permisos. No se admiten contraseñas locales. Sin configuración, el panel queda cerrado.

4. Omite la caché en /panel, /panel/* y /api/*. Respeta Cache-Control para /generated/* y revalida el HTML. Activa compresión y evita reglas que almacenen toda la web. Mide solicitudes al origen, bytes transferidos y proporción de aciertos antes de ajustar límites de tráfico. No hay un tope de gasto configurado. Antes de abrir las cargas públicas aplica límites en Cloudflare, supervisa el espacio de disco y define una política de retención.
5. Prueba que una cuenta de almacén no pueda leer costos ni escribir promociones, que una visita anónima no acceda a datos y que no se almacenen respuestas privadas. Verifica los encabezados desde el dominio final. Consulta [validación de Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) y [caché de Cloudflare](https://developers.cloudflare.com/cache/concepts/cache-control/).

## Datos y permisos

El panel `/panel` opera sobre los pedidos y productos de la tienda Node. Dirección administra todas las áreas y asigna permisos en **Equipo**. Las cuentas de Almacén gestionan fichas y existencias, Ventas gestiona clientes y pedidos, Precios y costos edita tarifas de producto y Marketing modifica promociones, portada y campañas. Da acceso en Cloudflare y asigna el rol en el panel. Las bajas también deben revocar la sesión en Access. La cuenta principal se establece con OFFICE_USERS.

En `/panel/registros` se conservan las tres tablas auxiliares anteriores y sus revisiones. Esas anotaciones son independientes del catálogo. Para publicar cambios en la tienda utiliza las secciones del nuevo panel.

Los pedidos de catálogo requieren confirmación manual del pago. Las pruebas de pasarelas de impresión usan respuestas simuladas. Revisa la integración y la conciliación antes de habilitar cobros reales.

## Servidor compartido y copias

El `Dockerfile` compila con `npm run build:origin` y ejecuta `node server/start.mjs`. En el servicio de alojamiento, monta un volumen persistente en `/data` con escritura para el usuario node. La imagen escucha en `0.0.0.0` y lee `PORT`, con 3000 como valor inicial. Usa una sola réplica, conserva el encabezado Host del dominio público, restringe el acceso directo al origen y comprueba `/` y `/panel` desde el dominio final. Nunca uses `npm run build` como último paso de compilación del servidor porque genera la versión estática.

El proceso lee `IMPRETAM_DB` y `IMPRETAM_BACKUPS`. En Docker apuntan a `/data/impretam.sqlite` y `/data/respaldos`. Ejecuta `npm run backup` antes de actualizar y programa copias fuera del volumen. Para migrar la tienda existente, detén la escritura, transfiere una copia privada al destino, inicia el servidor y verifica un pedido y un precio antes de reabrirlo. Un volumen vacío inicia otra tienda.

## Servicios opcionales

- El registro por correo y contraseña funciona con la base de datos. Para habilitar la opción de Google configura `IMPRETAM_GOOGLE_CLIENT_ID` y registra el origen de la tienda en el cliente web de Google.
- Para los códigos por correo configura `RESEND_API_KEY` e `IMPRETAM_FROM` con un remitente autorizado. Para las campañas y avisos agrega `IMPRETAM_PUBLIC_ORIGIN` con el dominio HTTPS de la tienda, sin barra final. Comprueba el enlace de baja y un envío controlado antes de contactar a tus suscriptores.
- Conserva las claves en el gestor de secretos del alojamiento y revisa el estado en **Configuración**. Ninguna credencial de servicio forma parte del repositorio.

## Control de calidad

Usa kebab-case para módulos nuevos, camelCase para funciones, PascalCase para clases y archivos *.test.mjs para pruebas. Conserva los identificadores de migraciones aplicadas y las claves de proyectos guardados. No edites generated a mano.

Antes de integrar cambios ejecuta npm run lint, npm run format:check, npm test, npm run build:origin y npm run build. El formateo se aplica progresivamente a los módulos incluidos en package.json. Revisa el diff y adjunta evidencia del comportamiento esperado, las pruebas y el plan de reversión. Para revertir, restaura la versión anterior del código y sus recursos juntos. Prueba la recuperación de la base desde una copia en un entorno aislado antes de reemplazar datos activos.

La integración continua comprueba estos controles y la vigencia de la salida estática. Son medidas de calidad y trazabilidad orientadas a ISO/IEC 25010 e ISO/IEC/IEEE 12207. La certificación requiere una evaluación aparte.
