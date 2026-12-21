# Operación de IMPRETAM

## Despliegue con Cloudflare

Esta versión requiere un servidor Node 24 con disco persistente y una sola instancia de escritura SQLite. El sitio estático de GitHub Pages conserva la redirección a Sites y no ejecuta el panel. No subas el repositorio completo como directorio público. Workers y Pages por sí solos no ejecutan este servidor.

1. Prepara una copia de seguridad de SQLite antes de actualizar. En un entorno de prueba, ejecuta `npm ci`, `npm run build:origin` y `node server/start.mjs`. La base aplica las migraciones de drizzle al iniciar. Define IMPRETAM_DB fuera del árbol público. Conserva web/dist durante la ejecución y despliega nuevas compilaciones de forma atómica.
2. Usa un túnel de Cloudflare al servicio en 127.0.0.1:3000. Conserva el Host público y HTTPS. Impide el acceso directo al origen. El servidor integrado de Vite es para desarrollo.
3. Crea una aplicación web de Cloudflare Access que cubra tanto /panel como todos sus descendientes. Permite solo al personal autorizado y exige segundo factor en el proveedor de identidad. Comprueba las dos rutas en una ventana privada. Configura estas variables en el proceso Node y reinicia. Los ejemplos no son cuentas reales.

```sh
ACCESS_TEAM=equipo
ACCESS_AUD=identificador-de-la-aplicacion
OFFICE_ORIGIN=https://taller.example.com
OFFICE_USERS='{"direccion@example.com":"admin","almacen@example.com":"inventory","compras@example.com":"costs","marketing@example.com":"promos"}'
```

ACCESS_TEAM es el prefijo de equipo.cloudflareaccess.com. OFFICE_ORIGIN no lleva barra final. Usa correos en minúsculas. Para retirar acceso, revoca la sesión en Access, elimina la entrada del mapa y reinicia. Nunca uses variables VITE_ para esta configuración. El servidor verifica firma, emisor, audiencia y caducidad del JWT antes de consultar permisos. No se admiten contraseñas locales. Sin configuración, el panel queda cerrado.

4. Omite la caché en /panel, /panel/* y /api/*. Respeta Cache-Control para /generated/* y revalida el HTML. Activa compresión y evita reglas que almacenen toda la web. Mide solicitudes al origen, bytes transferidos y proporción de aciertos antes de ajustar límites de tráfico. No hay un tope de gasto configurado. Antes de abrir las cargas públicas aplica límites en Cloudflare, supervisa el espacio de disco y define una política de retención.
5. Prueba que una cuenta de almacén no pueda leer costos ni escribir promociones, que una visita anónima no acceda a datos y que no se almacenen respuestas privadas. Verifica los encabezados desde el dominio final. Consulta [validación de Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) y [caché de Cloudflare](https://developers.cloudflare.com/cache/concepts/cache-control/).

## Datos y permisos

El rol admin gestiona los tres módulos. Cada rol limitado accede solo al suyo. Inventario registra unidades enteras, costos guarda centavos de MXN y promociones guarda porcentajes enteros como borradores. Cada referencia debe ser estable y distingue mayúsculas. La tabla office_history conserva autor, fecha y revisiones. Una edición desactualizada devuelve 409. Recarga la sección antes de volver a editar. Los listados muestran 50 registros por página.

El panel es independiente de la administración de tarifas y pedidos en Sites. No descuenta stock, no altera precios ni publica promociones. El servidor Node usa sesiones de invitado y pagos simulados. No lo habilites para cobros reales sin validar la integración comercial y la reconciliación de pedidos.

## Control de calidad

Usa kebab-case para módulos nuevos, camelCase para funciones, PascalCase para clases y archivos *.test.mjs para pruebas. Conserva los identificadores de migraciones aplicadas y las claves de proyectos guardados. No edites generated a mano.

Antes de integrar cambios ejecuta npm run lint, npm run format:check, npm test, npm run build:origin y npm run build. El formateo se aplica progresivamente a los módulos incluidos en package.json. Revisa el diff y adjunta evidencia del comportamiento esperado, las pruebas y el plan de reversión. Para revertir, restaura la versión anterior del código y sus recursos juntos. Prueba la recuperación de la base desde una copia en un entorno aislado antes de reemplazar datos activos.

La integración continua comprueba estos controles y la vigencia de la salida estática. Son medidas de calidad y trazabilidad orientadas a ISO/IEC 25010 e ISO/IEC/IEEE 12207. La certificación requiere una evaluación aparte.
