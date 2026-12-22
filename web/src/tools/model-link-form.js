export async function openModelSources(open, files = []) {
  const route = location.hash
  const { showSources } = await import('./model-sources.js')
  if (location.hash === route) showSources(open, files)
}
