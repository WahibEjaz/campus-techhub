import assert from 'node:assert/strict'
import test from 'node:test'
import { compare, fingerprint, mark, pack, unpack } from './similarity.js'

const a = 'The app reads soil moisture every ten minutes and opens the valve when the field is dry. The farmer sees the last seven days on one page.'
const b = 'Students pick a bus route and see on a map where the bus is right now, with the time it needs to reach their stop.'
const against = (text, others) => compare(fingerprint(text), Object.fromEntries(Object.entries(others).map(([id, other]) => [id, pack(fingerprint(other))])))

test('the same text is 100% similar', () => assert.equal(against(a, { x: a }).score, 100))
test('different texts are 0% similar', () => assert.deepEqual(against(a, { x: b }), { score: 0, matches: {} }))
test('capitals, accents and punctuation do not hide a copy', () => assert.equal(against(a.toUpperCase().replace(/[.]/g, ' !!'), { x: a }).score, 100))
test('half copied is about half', () => { const { score } = against(`${a} ${b}`, { x: a }); assert.ok(score > 40 && score < 60, String(score)) })
test('two sources add up', () => { const { score, matches } = against(`${a} ${b}`, { x: a, y: b }); assert.ok(score > 80); assert.deepEqual(Object.keys(matches), ['x', 'y']) })
test('a short text cannot match', () => assert.equal(against('Final year project', { x: 'Final year project' }).score, 0))
test('packing keeps every number', () => assert.deepEqual(unpack(pack(fingerprint(a))), fingerprint(a)))
test('long copies are still found', () => {
  const long = Array.from({ length: 20000 }, (_, i) => `word${(i * 7919) % 15013}`).join(' ')
  assert.equal(against(long, { x: long }).score, 100)
  assert.ok(against(long.split(' ').slice(0, 9000).join(' '), { x: long }).score > 90)
})
test('marking keeps the text and finds the copied part', () => {
  const parts = mark(`Intro here. ${a} The end of it.`, a)
  assert.equal(parts.map(part => part.text).join(''), `Intro here. ${a} The end of it.`)
  assert.equal(parts.filter(part => part.same).length, 1)
})
