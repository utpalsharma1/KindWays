export function memory() {
  const items = new Map()
  return {
    get: async (k) => structuredClone(items.get(k)),
    read: async (keys) => keys.map((k) => structuredClone(items.get(k))),
    commit: async (writes, v, n, guards = []) => {
      const verify = (pk, version) => {
        if ((items.get(pk)?.v ?? 0) !== version)
          throw Object.assign(Error('revision'), { name: 'Conflict' })
      }
      for (const { pk, v } of guards) verify(pk, v)
      writes.forEach((w, i) => verify(w.pk, i < n ? v : 0))
      for (const w of writes) items.set(w.pk, structuredClone(w))
    },
  }
}
