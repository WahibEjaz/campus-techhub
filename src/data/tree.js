// Two places to keep the data, with the same three functions:
//   watch(path, onValue, onDenied)  calls back now and after every change, returns a stop function
//   get(path)                       reads once
//   update({ path: value })         writes several places at the same time, null deletes
import { connectDatabaseEmulator, forceWebSockets, get, getDatabase, onValue, ref, update } from 'firebase/database'
import { app } from './firebase'
import { sampleData } from './seed'

/* ---- Firebase ---- */

// WebSockets only. The other way in loads scripts from outside, and the Content-Security-Policy refuses those.
forceWebSockets()
const db = getDatabase(app)
if (import.meta.env.VITE_EMULATOR) connectDatabaseEmulator(db, '127.0.0.1', 9000)

const ROOT = 'campus'
const at = path => ref(db, `${ROOT}/${path}`)

export const onlineTree = {
  watch: (path, onChange, onDenied) => onValue(at(path), found => onChange(found.val()), onDenied),
  get: async path => (await get(at(path))).val(),
  update: changes => update(ref(db, ROOT), changes),
}

/* ---- The demo, saved in this browser ---- */

const FILE = 'campus-demo'

function openBox() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(FILE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('tree')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function box(mode, use) {
  try {
    const opened = await openBox()
    return await new Promise(resolve => {
      const request = use(opened.transaction('tree', mode).objectStore('tree'))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(undefined)
    })
  } catch { return undefined } // private windows can refuse storage, and the demo still works without it
}

let tree
let loading
const watchers = new Set()

const load = () => (loading ??= box('readonly', store => store.get(FILE)).then(saved => { tree = saved ?? sampleData() }))
const read = path => path.split('/').reduce((node, key) => node?.[key], tree) ?? null

function write(path, value) {
  const keys = path.split('/')
  const last = keys.pop()
  tree = { ...tree }
  let node = tree
  for (const key of keys) node = node[key] = { ...node[key] }
  if (value === null) delete node[last]
  else node[last] = value
}

const related = (a, b) => `${a}/`.startsWith(`${b}/`) || `${b}/`.startsWith(`${a}/`)

export const demoTree = {
  watch(path, onChange) {
    const watcher = { path, onChange }
    load().then(() => { watchers.add(watcher); if (!watcher.stopped) onChange(read(path)) })
    return () => { watcher.stopped = true; watchers.delete(watcher) }
  },
  get: async path => { await load(); return read(path) },
  async update(changes) {
    await load()
    for (const [path, value] of Object.entries(changes)) write(path, value)
    for (const { path, onChange, stopped } of [...watchers]) {
      if (!stopped && Object.keys(changes).some(changed => related(changed, path))) onChange(read(path))
    }
    await box('readwrite', store => store.put(tree, FILE))
  },
  async reset() {
    tree = sampleData()
    for (const { path, onChange } of [...watchers]) onChange(read(path))
    await box('readwrite', store => store.put(tree, FILE))
  },
}
