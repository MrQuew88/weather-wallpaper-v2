'use client'

import { useApp } from '@/lib/context'
import Onboarding from '@/components/Onboarding'
import Dashboard from '@/components/Dashboard'

export default function Home() {
  const { onboardingDone } = useApp()

  if (!onboardingDone) {
    return <Onboarding />
  }

  return <Dashboard />
}
