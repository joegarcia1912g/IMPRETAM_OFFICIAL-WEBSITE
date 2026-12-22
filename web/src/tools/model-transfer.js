import { jump } from '../shared/common.js'

// A one-shot handoff between routes. Never put model bytes or private links in the hash.
const items = new WeakMap()
const projects = new WeakMap()
export function rememberProject(file, archive, hasChoices = true) {
  if (archive) projects.set(file, { archive, hasChoices })
}
export function sourceProject(file) {
  return projects.get(file)?.archive
}
export function hasProjectChoices(file) {
  return !!projects.get(file)?.hasChoices
}
let review
export function setBuildItem(file, item) {
  if (Number.isInteger(item)) items.set(file, item)
}
export function takeBuildItem(file) {
  const item = items.get(file)
  items.delete(file)
  return item
}
export function reviewModel(file, item) {
  setBuildItem(file, item)
  review = file
  jump('#revisar-stl')
}
export function takeReviewFile() {
  const file = review
  review = undefined
  return file
}
