import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { startJob, jobNames } from '@/lib/jobs'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Only the server's own timers know this token (NERDCRED_JOB_TOKEN in the app's env file).
function authorized(request) {
  const expected = process.env.NERDCRED_JOB_TOKEN
  const given = request.headers.get('x-job-token') || ''
  if (!expected || given.length !== expected.length) return false
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))
}

export async function POST(request, { params }) {
  if (!authorized(request)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { job } = await params
  if (!jobNames.includes(job)) return NextResponse.json({ error: 'Unknown job' }, { status: 404 })
  try {
    const started = await startJob(job)
    return NextResponse.json({ job, started }, { status: started ? 202 : 200 })
  } catch (err) {
    return NextResponse.json({ job, error: err.message }, { status: 500 })
  }
}

export async function GET(request, { params }) {
  if (!authorized(request)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { job } = await params
  const { rows } = await query('SELECT * FROM job_runs WHERE name = $1', [job])
  return NextResponse.json(rows[0] || { name: job, status: 'never run' })
}
