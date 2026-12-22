# Revisión, reparación y simulación de STL

Abre **Herramientas → Revisor de STL** o la ruta `#revisar-stl`. Selecciona o arrastra un STL binario o ASCII. El navegador procesa la geometría en un hilo local. Revisar, reparar, simular y descargar la copia no envían el modelo al taller. Se asumen milímetros. El límite de entrada es de 32 MB y 600 000 triángulos.

## Reparación en una copia

Si la revisión detecta un problema o una orientación global invertida, se intenta una corrección automática. El original permanece intacto. Una corrección válida muestra las operaciones realizadas, vuelve a calcular el diagnóstico y habilita **Descargar copia STL**. El archivo termina en `-reparado.stl`. El visor 3D y la simulación utilizan la versión seleccionada.

Pulsa **Volver al original** para ver el diagnóstico inicial sin repetir la reparación. El botón **Reparar una copia** permite volver a intentarlo. Al cambiar de archivo o abandonar la herramienta se libera el modelo.

El proceso recalcula las normales a partir de los vértices. Al identificar puntos coincidentes a una precisión de 0.00000001 mm conserva la primera coordenada original. Elimina caras idénticas aunque estén recorridas al revés, descarta triángulos sin área y orienta las caras contiguas de manera que recorran su arista compartida en sentidos opuestos. Se respeta la orientación predominante de cada envolvente para preservar cavidades internas.

Solo se rellena un hueco si hay exactamente tres aristas libres en toda la malla, forman un triángulo y una cara vecina continúa en el mismo plano al otro lado de una arista. No se inventan vértices. La copia debe superar otra vez las comprobaciones de cierre, orientación y volumen, y conservar las dimensiones exteriores. La salida es STL binario con geometría y normales. No conserva metadatos ni extensiones de color.

Si hay bordes ambiguos, varios huecos, una arista compartida por más de dos caras, geometría no finita o una copia que falla las pruebas, conserva el original y revisa esas zonas en el editor. El análisis de cierre no certifica que el modelo esté libre de autointersecciones, paredes demasiado finas o problemas de impresión.

## Explorar las capas

La vista superior muestra la intersección del STL con un plano horizontal. **Z** se mide desde el punto más bajo de la pieza. Cada corte pasa por la mitad de la capa, incluso cuando la última es más delgada. La reproducción avanza una capa por paso. Usa las flechas para revisar una capa concreta o arrastra el control para saltar.

El área coloreada indica la sección geométrica, incluidos los vacíos interiores. Los cortes de más de 15 000 segmentos se muestran solo con contornos para limitar el trabajo de dibujo. La vista no calcula trayectorias, soportes ni código para la impresora.

## Interpretar las estimaciones

El perfil inicial usa una altura de capa de 0.2 mm, relleno del 20 %, densidad de ejemplo de 1.24 g/cm³ y velocidad de 60 mm/s. Ajusta estos cuatro valores al material y al perfil de tu impresora. La longitud asume filamento de 1.75 mm.

- **Material.** La estimación de la piel exterior multiplica la superficie por 0.9 mm y toma como máximo el volumen sólido. El porcentaje de relleno se aplica al volumen restante. Multiplicar los cm³ resultantes por la densidad da el peso en gramos. Para la longitud se divide el volumen entre el área de la sección circular del filamento.
- **Tiempo.** La calculadora de velocidad obtiene el flujo de una línea redondeada de 0.45 mm de ancho con la altura y velocidad elegidas. El flujo queda limitado a 12 mm³/s. Se divide el volumen de material entre el flujo y se redondea hacia arriba al minuto.

Las piezas pequeñas o con paredes finas pueden quedar sobreestimadas por la aproximación de la piel. El tiempo describe la extrusión y excluye calentamiento, viajes, aceleraciones, soportes, purgas y cambios de material. Confirma duración y consumo en el laminador.

## Comprobación

Desde la raíz del proyecto, con las dependencias instaladas, ejecuta `node web/tests/stl-check.test.mjs` y `node web/tests/stl-repair.test.mjs`. La segunda prueba cubre conservación del original, reparación y rechazos, cavidades, cortes trasladados, capas vacías, último corte parcial y estimación de consumo y tiempo.
