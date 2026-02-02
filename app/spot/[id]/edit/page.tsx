'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useApp } from '@/lib/context'
import Header from '@/components/Header'
import SportSelector from '@/components/SportSelector'
import type { SportType } from '@/lib/sports'
import { t } from '@/lib/i18n'

export default function EditSpotPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const { spots, updateSpot, lang } = useApp()
  const spot = spots.find((s) => s.id === id)

  const [sport, setSport] = useState<SportType | null>(spot?.sport || null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!spot || !sport) return

    setIsSubmitting(true)
    const success = await updateSpot(spot.id, { sport })

    if (success) {
      router.push(`/spot/${spot.id}`)
    } else {
      setIsSubmitting(false)
      alert(t(lang, 'error.update'))
    }
  }

  if (!spot) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="max-w-lg mx-auto p-4">
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🔍</div>
            <h2 className="text-lg font-medium text-white mb-2">
              Spot introuvable
            </h2>
            <Link href="/" className="text-[#7dd3fc] hover:underline">
              Retour à l&apos;accueil
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const sportEmoji = {
    fishing: '🎣',
    mtb: '🚵',
    ski: '⛷️',
    golf: '⛳',
    hiking: '🥾',
  }[spot.sport]

  return (
    <div className="min-h-screen">
      <Header />

      <main className="max-w-lg mx-auto p-4">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          ← {t(lang, 'nav.back')}
        </button>

        {/* Spot info */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{sportEmoji}</span>
            <div>
              <h1 className="text-2xl font-bold text-white">{spot.name}</h1>
              {spot.region && (
                <p className="text-gray-400 text-sm">{spot.region}</p>
              )}
            </div>
          </div>
        </div>

        {/* Edit form */}
        <div>
          <h2 className="text-lg font-medium text-white mb-2">
            {t(lang, 'edit.changeSport')}
          </h2>
          <p className="text-gray-400 mb-6 text-sm">
            {t(lang, 'edit.description')}
          </p>

          <SportSelector value={sport} onChange={setSport} />

          <div className="flex gap-3 mt-8">
            <button
              onClick={() => router.back()}
              className="flex-1 py-3 bg-white/5 border border-white/10 text-white font-medium rounded-xl hover:bg-white/10 transition-colors"
            >
              {t(lang, 'action.cancel')}
            </button>
            <button
              onClick={handleSubmit}
              disabled={!sport || sport === spot.sport || isSubmitting}
              className="flex-1 py-3 bg-[#7dd3fc] text-[#0d1b2a] font-semibold rounded-xl hover:bg-[#67c7f5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? '...' : t(lang, 'action.save')}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
