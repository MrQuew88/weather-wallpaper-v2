'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/context'
import Header from '@/components/Header'
import LocationSearch, { type LocationResult } from '@/components/LocationSearch'
import SportSelector from '@/components/SportSelector'
import type { SportType } from '@/lib/sports'

type Step = 'location' | 'sport'

export default function AddSpotPage() {
  const router = useRouter()
  const { addSpot, lang } = useApp()

  const [step, setStep] = useState<Step>('location')
  const [location, setLocation] = useState<LocationResult | null>(null)
  const [sport, setSport] = useState<SportType | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleLocationSelect = (loc: LocationResult) => {
    setLocation(loc)
    setStep('sport')
  }

  const handleSubmit = async () => {
    if (!location || !sport) return

    setIsSubmitting(true)
    const newSpot = await addSpot({
      name: location.name,
      region: location.admin1 || location.country,
      lat: location.latitude,
      lon: location.longitude,
      sport,
      lang,
    })

    if (newSpot) {
      router.push(`/spot/${newSpot.id}`)
    } else {
      setIsSubmitting(false)
      alert('Erreur lors de la création du spot')
    }
  }

  return (
    <div className="min-h-screen">
      <Header />

      <main className="max-w-lg mx-auto p-4">
        {/* Back button */}
        <button
          onClick={() => step === 'sport' ? setStep('location') : router.back()}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          ← Retour
        </button>

        {step === 'location' && (
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">
              Ajouter un spot
            </h1>
            <p className="text-gray-400 mb-6">
              Recherchez le lieu où vous pratiquez votre activité.
            </p>

            <LocationSearch onSelect={handleLocationSelect} />

            {location && (
              <div className="mt-4 p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📍</span>
                  <div>
                    <div className="font-medium text-white">{location.name}</div>
                    <div className="text-sm text-gray-400">
                      {location.admin1 && `${location.admin1}, `}{location.country}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'sport' && location && (
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">
              Choisir le sport
            </h1>
            <p className="text-gray-400 mb-6">
              Quel sport pratiquez-vous à <span className="text-white">{location.name}</span> ?
            </p>

            <SportSelector value={sport} onChange={setSport} />

            <button
              onClick={handleSubmit}
              disabled={!sport || isSubmitting}
              className="w-full mt-8 py-4 bg-[#7dd3fc] text-[#0d1b2a] font-semibold rounded-xl hover:bg-[#67c7f5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Création...' : 'Créer le spot'}
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
