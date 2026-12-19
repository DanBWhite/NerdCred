import { adsenseClient } from '@/lib/ads'

export const dynamic = 'force-dynamic'

// Required by AdSense: declares Google as an authorised seller for this site.
export function GET() {
  const client = adsenseClient()
  const body = client ? `google.com, ${client.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n` : '# Ads are not set up yet\n'
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } })
}
