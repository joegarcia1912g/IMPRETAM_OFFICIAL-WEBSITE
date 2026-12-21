import { vectorize } from './vectorize.js'
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: vectorize(data) })
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}
