// All contours are in the XY plane. The shared text engine closes the base
// around the visible letters so both colors export as one watertight STL.
export function letteringTools({
  point,
  circle,
  rectangle,
  spark,
  merge,
  expand,
  reversed,
  outline,
  solid,
  input,
  measure,
  style,
  body,
  relief,
  colors,
}) {
  function tool(fields, palette, render) {
    fields = [...fields, body, relief, ...colors(...palette)]
    const defaults = Object.fromEntries(fields.map(({ key, value }) => [key, value]))
    return { fields, build: (params) => render({ ...defaults, ...params }) }
  }
  const hole = measure('orificio', 'Diámetro del orificio', 4.5, 3, 6, 0.5)
  const mounting = {
    key: 'fijacion',
    label: 'Fijación',
    type: 'select',
    value: '5',
    options: [
      { value: 'ninguna', label: 'Sin orificios' },
      ...['4', '5', '6'].map(value => ({ value, label: 'Dos orificios de ' + value + ' mm' })),
    ],
  }
  const round = (vertices, radius) => expand([vertices.map(([x, y]) => point(x, y))], radius)

  function house(p) {
    const w = p.ancho - 2
    const base = round(
      [
        [-0.42 * w, -0.32 * w],
        [0.42 * w, -0.32 * w],
        [0.42 * w, 0.04 * w],
        [0.5 * w, 0.04 * w],
        [0.34 * w, 0.17 * w],
        [0.34 * w, 0.31 * w],
        [0.23 * w, 0.31 * w],
        [0.23 * w, 0.26 * w],
        [0, 0.45 * w],
        [-0.5 * w, 0.04 * w],
        [-0.42 * w, 0.04 * w],
      ],
      1,
    )
    base.push(reversed(circle(0, 0.255 * w, p.orificio / 2)))
    const second = p.segunda?.trim()
    const text = second
      ? [
          ...outline(p.texto, p.fuente, 0.75 * w, 0.158 * w, 0, -0.079 * w),
          ...outline(second, 'barlow', 0.73 * w, 0.1 * w, 0, -0.239 * w, 0.024),
        ]
      : outline(p.texto, p.fuente, 0.75 * w, 0.23 * w, 0, -0.14 * w)
    text.push(rectangle(0, 0.05 * w, 0.74 * w, 1.4, 0.6))
    return solid(base, p, text)
  }

  function hotel(p) {
    const h = p.alto - 5
    const base = round(
      [
        [-0.285 * h, -0.055 * h],
        [-0.055 * h, -h / 2],
        [0.055 * h, -h / 2],
        [0.285 * h, -0.055 * h],
        [0.285 * h, 0.055 * h],
        [0.055 * h, h / 2],
        [-0.055 * h, h / 2],
        [-0.285 * h, 0.055 * h],
      ],
      2.5,
    )
    base.push(reversed(circle(0, 0.395 * h, p.orificio / 2)))
    const title = p.hotel?.trim()
    const text = title
      ? [
          ...outline(title, 'barlow', 0.39 * h, 0.078 * h, 0, 0.155 * h, 0.07),
          ...outline(p.texto, p.fuente, 0.435 * h, 0.175 * h, 0, -0.04 * h),
        ]
      : outline(p.texto, p.fuente, 0.435 * h, 0.24 * h)
    text.push(spark(0, -0.275 * h, 0.065 * h))
    return solid(base, p, text)
  }

  function medal(p) {
    const r = p.diametro / 2
    const base = merge([circle(0, 0, r), rectangle(0, r + 1, p.cinta + 8, 16, 4)])
    base.push(reversed(rectangle(0, r + 2, p.cinta, 3.2, 1.4)))
    const text = [
      ...outline(p.texto, p.fuente, 1.49 * r, 0.43 * r),
      circle(0, 0, r - 2.4),
      reversed(circle(0, 0, r - 3.8)),
      spark(0, 0.55 * r, 0.2 * r),
    ]
    if (p.segunda?.trim())
      text.push(...outline(p.segunda, 'barlow', 0.96 * r, 0.2 * r, 0, -0.55 * r, 0.025))
    else text.push(spark(0, -0.55 * r, 0.13 * r))
    for (const side of [-1, 1]) text.push(spark(side * 0.31 * r, 0.47 * r, 0.105 * r))
    return solid(base, p, text)
  }

  function ornament(p) {
    const r = p.radio - 1.5
    const vertices = Array.from({ length: 10 }, (_, j) => {
      const angle = Math.PI / 2 + (j * Math.PI) / 5
      const length = j % 2 ? r * 0.56 : r
      return [length * Math.cos(angle), length * Math.sin(angle)]
    })
    const base = round(vertices, 1.5)
    base.push(reversed(circle(0, 0.72 * r, p.orificio / 2)))
    const text = outline(p.texto, p.fuente, r * 1.01, r * 0.32)
    for (const side of [-1, 1]) {
      text.push(spark(side * 0.31 * r, 0.32 * r, 0.075 * r))
      text.push(spark(side * 0.31 * r, -0.32 * r, 0.075 * r))
    }
    return solid(base, p, text)
  }

  function direction(p) {
    const sign = p.direccion === 'izquierda' ? -1 : 1
    const w = p.ancho - 4
    const points = [
      [-0.5 * w, -0.13 * w],
      [0.22 * w, -0.13 * w],
      [0.22 * w, -0.225 * w],
      [0.5 * w, 0],
      [0.22 * w, 0.225 * w],
      [0.22 * w, 0.13 * w],
      [-0.5 * w, 0.13 * w],
    ]
    const base = round(sign === 1 ? points : points.reverse().map(([x, y]) => [-x, y]), 2)
    if (p.fijacion === 'ninguna')
      return solid(base, p, outline(p.texto, p.fuente, 0.67 * w, 0.19 * w, -0.14 * sign * w))
    for (const x of [-0.45, 0.32]) base.push(reversed(circle(sign * x * w, 0, p.fijacion / 2)))
    return solid(base, p, outline(p.texto, p.fuente, 0.605 * w, 0.19 * w, -0.095 * sign * w))
  }

  function hours(p) {
    const w = p.ancho
    const base = [rectangle(0, 0, w, 0.55 * w, 0.07 * w)]
    if (p.fijacion !== 'ninguna')
      for (const sign of [-1, 1])
        base.push(reversed(circle(sign * 0.43 * w, 0.203 * w, p.fijacion / 2)))
    if (!p.horas?.trim()) return solid(base, p, outline(p.texto, p.fuente, 0.76 * w, 0.32 * w))
    const text = [
      ...outline(p.texto, p.fuente, 0.73 * w, 0.137 * w, 0, 0.125 * w),
      ...outline(p.horas, 'barlow', 0.86 * w, 0.105 * w, 0, -0.116 * w),
      spark(0, 0, 0.04 * w),
    ]
    for (const sign of [-1, 1]) {
      text.push(rectangle(sign * 0.244 * w, 0, 0.35 * w, 2, 0.9))
    }
    return solid(base, p, text)
  }

  return {
    casita: tool(
      [
        input('texto', 'Nombre o número', 'CASA 8', 10),
        input('segunda', 'Segunda línea opcional', '', 14),
        style('poppins'),
        measure('ancho', 'Ancho total', 52, 44, 70),
        hole,
      ],
      ['#fff1d8', '#ed6350'],
      house,
    ),
    hotel: tool(
      [
        input('hotel', 'Alojamiento opcional', 'TULUM', 12),
        input('texto', 'Número de habitación', '207', 5),
        style('righteous'),
        measure('alto', 'Altura total', 78, 60, 100),
        hole,
      ],
      ['#ffe0a0', '#166961'],
      hotel,
    ),
    medalla: tool(
      [
        input('texto', 'Premio o nombre', 'CAMPEÓN', 14),
        input('segunda', 'Puesto o fecha opcional', '', 12),
        style('barlow'),
        measure('diametro', 'Diámetro', 68, 52, 92),
        measure('cinta', 'Ancho de ranura', 22, 12, 28),
      ],
      ['#ffce61', '#56359f'],
      medal,
    ),
    estrella: tool(
      [
        input('texto', 'Nombre', 'Lucía', 12),
        style('pacifico'),
        measure('radio', 'Radio hasta la punta', 45, 35, 65),
        measure('orificio', 'Diámetro del orificio', 4.4, 3, 6, 0.1),
      ],
      ['#fff9e6', '#e25587'],
      ornament,
    ),
    flecha: tool(
      [
        input('texto', 'Destino', 'SALIDA', 18),
        style('barlow'),
        {
          key: 'direccion',
          label: 'Dirección',
          type: 'select',
          value: 'derecha',
          options: [
            { value: 'derecha', label: 'Derecha' },
            { value: 'izquierda', label: 'Izquierda' },
          ],
        },
        measure('ancho', 'Ancho total', 155, 105, 220),
        mounting,
      ],
      ['#ffffff', '#08776b'],
      direction,
    ),
    horario: tool(
      [
        input('texto', 'Título', 'ABIERTO', 16),
        input('horas', 'Horario opcional', 'Lun a sáb 9 a 18 h', 28),
        style('lilita'),
        measure('ancho', 'Ancho total', 170, 120, 220),
        mounting,
      ],
      ['#ffe5ac', '#163764'],
      hours,
    ),
  }
}
