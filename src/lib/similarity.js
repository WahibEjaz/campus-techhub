// How two projects are compared.
//
// 1. A text is cut into every run of 5 words ("shingles").
// 2. Each run becomes a number (a hash). The set of numbers is the project's fingerprint.
// 3. The score is the share of a project's fingerprint that also appears in another project.
//
// Fingerprints cannot be turned back into text, so they can be compared without showing anyone's work.

const RUN = 5
const LIMIT = 6000 // fingerprints kept for one project

export const words = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').match(/[\p{L}\p{N}]+/gu) ?? []

function hash(text) {
  let value = 0x811c9dc5 // FNV-1a
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193) >>> 0
  return value
}

const runs = list => (list.length < RUN ? [] : list.slice(RUN - 1).map((_, i) => hash(list.slice(i, i + RUN).join(' '))))

// Long texts keep the smallest numbers. Two copies of a text always keep the same ones.
export function fingerprint(text) {
  const all = [...new Set(runs(words(text)))]
  return all.length > LIMIT ? all.sort((a, b) => a - b).slice(0, LIMIT) : all
}

export const pack = prints => prints.map(number => number.toString(36)).join(' ')
export const unpack = packed => (packed ? packed.split(' ').map(text => parseInt(text, 36)) : [])

// A shortened fingerprint says nothing about numbers above its highest one
const highest = prints => (prints.length === LIMIT ? prints[LIMIT - 1] : Infinity)

// others: { projectId: packed fingerprint }
export function compare(prints, others) {
  if (!prints.length) return { score: 0, matches: {} }
  const found = new Set()
  const matches = {}
  let checked = highest(prints)
  for (const [id, packed] of Object.entries(others)) {
    const list = unpack(packed)
    const theirs = new Set(list)
    const top = Math.min(highest(prints), highest(list))
    const mine = prints.filter(number => number <= top)
    const same = mine.filter(number => theirs.has(number))
    const share = mine.length ? Math.round((same.length / mine.length) * 100) : 0
    if (share >= 3) { matches[id] = share; checked = Math.min(checked, top) }
    same.forEach(number => found.add(number))
  }
  const all = prints.filter(number => number <= checked)
  return { score: Math.round((all.filter(number => found.has(number)).length / all.length) * 100), matches }
}

// Splits a text into parts, and marks the ones that also appear in the other text
export function mark(text, other) {
  const theirs = new Set(runs(words(other)))
  const spots = [...text.matchAll(/[\p{L}\p{N}]+/gu)]
  const list = spots.map(spot => words(spot[0]).join(''))
  const same = new Array(spots.length).fill(false)
  runs(list).forEach((number, i) => { if (theirs.has(number)) same.fill(true, i, i + RUN) })

  const parts = []
  let from = 0
  for (let i = 0; i < spots.length; i++) {
    if (!same[i]) continue
    let last = i
    while (same[last + 1]) last++
    const start = spots[i].index
    const end = spots[last].index + spots[last][0].length
    if (start > from) parts.push({ text: text.slice(from, start), same: false })
    parts.push({ text: text.slice(start, end), same: true })
    from = end
    i = last
  }
  if (from < text.length) parts.push({ text: text.slice(from), same: false })
  return parts
}
