// Geometry stays owned by the editor. Replacing a source starts a new history.
export function designHistory() {
  let previous = [], next = [], current, lastKey, lastTime
  function reset(state) {
    previous = []
    next = []
    current = { ...state }
    lastKey = undefined
  }
  function record(state, time = Date.now()) {
    if (!current) return reset(state)
    const keys = new Set([...Object.keys(current), ...Object.keys(state)])
    const changed = [...keys].filter(key => !Object.is(current[key], state[key]))
    if (!changed.length) return
    const key = changed.length === 1 ? changed[0] : null
    if (!key || key !== lastKey || time - lastTime > 450) {
      previous.push(current)
      if (previous.length > 40) previous.shift()
    }
    lastTime = time
    lastKey = key
    next = []
    current = { ...state }
  }
  function move(forward) {
    const from = forward ? next : previous
    if (!from.length) return
    const to = forward ? previous : next
    to.push(current)
    lastKey = undefined
    current = from.pop()
    return { ...current }
  }
  return { record, reset, move,
    get canUndo() { return !!previous.length },
    get canRedo() { return !!next.length },
  }
}

export function dimensionsLabel(size, inches) {
  return size.map(mm => +(inches ? mm / 25.4 : mm).toFixed(inches ? 3 : 1))
    .join(' × ') + (inches ? ' in' : ' mm')
}
