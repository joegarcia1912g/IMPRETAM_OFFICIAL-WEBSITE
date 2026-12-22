export function modelByteLimit(name) {
  if (/\.stl$/i.test(name)) return 160000000
  if (/\.3mf$/i.test(name)) return 80000000
  if (/\.zip$/i.test(name)) return 180000000
  if (/\.obj$/i.test(name)) return 24000000
  return 0
}
