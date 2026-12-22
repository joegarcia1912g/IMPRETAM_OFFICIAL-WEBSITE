# Guardar un diseño y continuar en otra computadora

## Continuar en otro equipo

1. Abre **Autoguardado** en el editor y termina una modificación válida. Si aparece **Elegir archivo sincronizado**, úsalo para crear un archivo en una carpeta privada que ya tengas sincronizada con Drive, OneDrive u otro servicio. Elige un nombre nuevo para conservar versiones anteriores.
2. Espera a que aparezca **Archivo guardado** y confirma la sincronización en la aplicación de tu carpeta. El mensaje de IMPRETAM indica que se escribió el archivo. La transferencia a la nube depende del programa que sincroniza la carpeta.
3. En el otro equipo, abre **Mis diseños → Abrir proyecto** y elige el archivo `.impretam`. También puedes arrastrarlo a la página. Para seguir actualizando el archivo, vuelve a seleccionarlo en **Autoguardado**. Evita editarlo en dos equipos al mismo tiempo.

Si tu navegador no ofrece el selector o no tienes una carpeta sincronizada, usa **Descargar copia**. Guarda el archivo en tu espacio privado de nube y ábrelo en el otro dispositivo. En esta modalidad vuelve a descargar la copia después de cada sesión.

Los archivos `.impretam` conservan los parámetros editables y la fuente del modelo importado. Los proyectos de Kit Card usan su propio formato `.kitcard` y se abren desde ese editor. Un STL exportado para imprimir no conserva los ajustes de edición.

## Recuperar en el mismo navegador

Cada sesión de edición mantiene su propio borrador local. Tras un cambio válido, la aplicación espera unos 900 ms sin cambios para guardar la última versión. En **Mis diseños → Recuperar borradores de este navegador** puedes abrir, descargar o eliminar un borrador de diseño. Abrirlo no modifica la copia anterior. **Guardar** sigue creando una entrada con nombre en Mis diseños.

**Pausar** detiene el autoguardado y desconecta el archivo elegido. Al reanudar, el guardado vuelve al navegador. Selecciona nuevamente el archivo si quieres actualizarlo. **Desconectar archivo** deja activo el guardado local.

El navegador guarda los borradores en IndexedDB para el perfil y la dirección de la página actuales. Borrar los datos del sitio, cambiar de navegador, usar una sesión privada o quedarse sin almacenamiento puede impedir recuperarlos. En una computadora compartida, usa tu propio perfil y elimina las copias locales cuando ya no sean necesarias.

## Privacidad y conflictos

Los diseños permanecen en el navegador y en el destino que selecciones. Esta función no envía archivos a GitHub, no solicita credenciales de nube y no conserva permisos de escritura entre sesiones. El servidor local identifica a un visitante mediante una cookie del navegador, insuficiente para recuperar sus diseños desde otra computadora.

El editor comprueba el tamaño y la fecha de modificación antes de escribir y antes de confirmar cada sustitución. Si detecta un cambio externo o pierde el permiso, desconecta el destino y sigue intentando guardar el borrador local. Revisa las dos versiones y utiliza un nombre nuevo. Esta comprobación no sustituye el historial de versiones de tu servicio de almacenamiento y puede no detectar cambios con igual tamaño y fecha.

## Verificación

Desde la carpeta `web`, ejecuta `node tests/autosave.test.mjs` para probar la cola de escritura, permisos, conflictos y separación de borradores con destinos simulados. Ejecuta `node tests/project.test.mjs` para validar la lectura de proyectos editables y archivos de origen.
