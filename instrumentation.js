// Next.js calls onRequestError for every uncaught server error; we keep them for the admin dashboard.
export async function register() {}

export async function onRequestError(err, request) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  try {
    const { recordError } = await import('./lib/analytics')
    await recordError({ source: 'server', message: err?.message || String(err), stack: err?.stack, path: request?.path })
  } catch {}
}
