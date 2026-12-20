import { redirect } from 'next/navigation'

// Platforms now live on the Profile page
export default function Platforms() {
  redirect('/me/profile#platforms')
}
