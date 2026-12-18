import { NextResponse } from 'next/server'
import { RECOMMENDATIONS } from '@/lib/data'

export async function GET() {
  return NextResponse.json(RECOMMENDATIONS)
}
