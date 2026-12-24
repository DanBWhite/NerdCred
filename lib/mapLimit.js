// Runs fn over items with at most `limit` running at once (for outside APIs and per-game work).
export async function mapLimit(items, limit, fn) {
  let i = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) await fn(items[i++])
  }))
}
