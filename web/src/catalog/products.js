export const sections = [
  ['filamentos', 'Filamentos', 'Bobinas de PLA', 'Layers'],
  ['repuestos', 'Repuestos', 'Piezas para tu impresora', 'Settings2'],
  ['creaciones', 'Creaciones', 'Llaveros y archivos STL', 'Sparkles'],
]

const rolls = [
  ['Rojo', '#c82342'], ['Verde', '#36a15d'], ['Negro', '#292934'], ['Blanco', '#fff'],
].map(([color, hex]) => ({
  name: 'PLA Pro · ' + color, hex, file: 'pla-' + color.toLowerCase() + '.jpg',
  category: 'filamentos', spec: 'PLA · 1.75 mm',
  info: 'Para figuras, prototipos y piezas decorativas. Confirma el tono y la presentación de la bobina con el taller.',
}))
const parts = [
  ['Hotend de acero', 'A1 / A1 mini', 'hotend-a1', 'Boquilla de acero endurecido. Indica el diámetro que necesitas al cotizar.'],
  ['Ensamble calefactor', 'A1 / A1 mini', 'calentador', 'Conjunto de calentamiento del hotend. Confirma el modelo de tu impresora antes de pedirlo.'],
  ['Hotend de 0.4 mm', 'P1P / P1S / X1C', 'hotend-p1', 'Boquilla de acero endurecido. Consulta qué accesorios necesitas para instalarla.'],
  ['Hotend de 0.8 mm', 'Serie A1', 'hotend-08', 'Boquilla de mayor diámetro para imprimir líneas anchas. Confirma la versión de tu equipo.'],
  ['Hotend ensamblado', 'X1C · 0.4 mm', 'hotend-x1', 'Conjunto de hotend con boquilla de acero endurecido para la serie X1C.'],
].map(([name, series, file, info]) => ({
  name, featured: file === 'hotend-x1', spec: 'Bambu Lab ' + series, category: 'repuestos', file: file + '.webp', info,
}))
export const products = [...rolls, ...parts]
