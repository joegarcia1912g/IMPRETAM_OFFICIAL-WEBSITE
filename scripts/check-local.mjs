// Reuse a running IMPRETAM instance without opening an unrelated app on the same port.
try {
  const result = await fetch('http://127.0.0.1:5173/', {
    redirect: 'error',
    signal: AbortSignal.timeout(3000),
  })
  const html = await result.text()
  if (!result.ok || !/<title>[^<]*IMPRETAM<\/title>/i.test(html)) process.exitCode = 1
} catch {
  process.exitCode = 1
}
