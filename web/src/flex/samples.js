// Original models in millimetres. The belly is trimmed at the print bed.
export function sample(M, id) {
  const S = M.Manifold
  const ball = (x, y, z, a, b = a, c = b, seg = 24) =>
    S.sphere(1, seg).scale([a, b, c]).translate(x, y, z)
  const link = (p, q) => S.hull([ball(...p), ball(...q)])
  const trim = (s) => s.trimByPlane([0, 0, 1], 0)
  if (id === 'vaso')
    return S.revolve(
      [
        [
          [0, 0],
          [19.4, 0],
          [20, 0.6],
          [22.7, 35],
          [23.4, 35],
          [23.9, 36],
          [23.9, 37],
          [26, 64],
          [27, 64],
          [27.3, 65],
          [27.3, 67.5],
          [26.8, 68],
          [24, 68],
          [23.5, 67.5],
          [23.5, 65],
          [0, 65],
        ],
      ],
      80,
    )
  if (id === 'dado') {
    let b = S.hull(
      [-24, 24].flatMap((x) => [-24, 24].flatMap((y) => [-24, 24].map((z) => ball(x, y, z + 29, 5)))),
    )
    return S.difference([
      b,
      ...[
        [-13, -13],
        [13, -13],
        [0, 0],
        [-13, 13],
        [13, 13],
      ].map(([x, y]) => ball(x, y, 59, 4.5)),
      ball(0, -30, 29, 5),
      ball(30, 10, 19, 5),
      ball(30, -10, 39, 5),
    ])
  }
  if (id === 'limon') return trim(S.hull([ball(0, 0, 35, 32, 31, 40, 48), ball(0, 0, 76, 5, 5, 5)]))
  if (id === 'manzana')
    return trim(
      S.union([
        ball(-9, 0, 27, 28, 31, 31, 40),
        ball(9, 0, 27, 28, 31, 31, 40),
        link([0, 0, 51, 2.9], [4, 0, 65, 2.2]),
      ]),
    )
  if (id === 'capsula') return trim(link([-63, 0, 9, 17, 17, 15], [63, 0, 9, 17, 17, 15]))
  const dragon = id === 'dragon',
    shark = id === 'tiburon'
  const parts = []
  // A single continuous, gently tapering torso.
  const profile = shark
    ? [
        [0, -80],
        [3, -79],
        [13, -72],
        [19, -58],
        [21, -38],
        [20, -16],
        [17, 11],
        [12, 43],
        [8, 62],
        [4, 76],
        [0, 80],
      ]
    : [
        [0, -66],
        [9, -60],
        [14, -45],
        [16, -27],
        [15.8, -9],
        [14, 20],
        [12.4, 40],
        [10, 55],
        [6, 70],
        [2.5, 79],
        [0, 81],
      ]
  parts.push(S.revolve([profile], 40).rotate(0, 90, 0).scale([1, 1, 0.92]).translate(0, 0, 6.4))
  if (shark) {
    parts.push(
      link([-8, 0, 19, 14, 5, 6], [7, 0, 42, 1.3]),
      link([60, 0, 7, 12, 5, 7], [78, 0, 27, 1.6]),
    )
    for (const side of [1, -1]) {
      parts.push(link([-23, side * 13, 6, 13, 9, 6], [0, side * 41, 1.5, 2.4]))
      parts.push(ball(-57, side * 14, 16.4, 4))
    }
  } else {
    parts.push(ball(-58, 0, 10, 24, 23, 16, 36))
    if (dragon) {
      parts.push(ball(-76, 0, 6, 13, 16, 9))
      for (let x = -34; x <= 65; x += 12) {
        const h = 21 - Math.max(0, x) * 0.124
        parts.push(link([x, 0, h - 3, 7, 5.5, 5], [x + 5, 0, h + 7, 1.3]))
      }
    } else parts.push(link([27, 0, 11, 16, 3, 13], [66, 0, 7, 7, 2, 10]))
    for (const side of [-1, 1]) {
      // Oval eyelids and inset pupils.
      const ex = dragon ? -67 : -68,
        ey = side * 13
      parts.push(ball(ex, ey, 21, 6, 5.5, 5), ball(ex - 1.2, ey + 0.45 * side, 24.2, 3.55, 3.3, 2.4))
      if (dragon) {
        parts.push(link([-49, side * 11, 20, 6.8], [-39, side * 16, 34, 1.5]))
        parts.push(ball(-81, side * 6, 13.4, 2.25, 2, 1.8))
        parts.push(link([-22, side * 10, 12, 9, 6, 7], [-7, side * 32, 19, 2, 2, 2]))
      } else {
        for (let k = -1; k <= 1; k++) {
          const x = -52 + k * 8,
            y = side * (32 + (k === 0 ? 4 : 0)),
            z = 11 + 5 * k
          parts.push(link([x, side * 16, 11, 4.3], [x + 4 * k, y, z, 3.45]))
        }
      }
      for (const x of [-28, 36]) {
        const y = side * (x < 0 ? 21 : 18)
        parts.push(link([x, side * 7, 6, 6], [x - 3, y, 2, 5.4, 5.5, 4.4]))
        for (const d of [-1, 0, 1])
          parts.push(link([x - 4, y + d * 2, 2.2, 2.7], [x - 10 + Math.abs(d), y + 4 * d, 1.5, 1.95]))
      }
    }
  }
  let obj = trim(S.union(parts))
  if (!shark) {
    const mouth = []
    for (let j = -4; j <= 4; j++) {
      let y = j * 1.55
      const face = (t) => [
        -58 - 24 * Math.sqrt(1 - (t / 23) ** 2 - ((4 + 0.052 * t * t) / 16) ** 2),
        t,
        14 + 0.052 * t * t,
        1.05,
      ]
      if (j < 4) mouth.push(link(face(y), face(y + 1.55)))
    }
    if (!dragon) obj = S.difference([obj, ...mouth])
  }
  return obj
}
