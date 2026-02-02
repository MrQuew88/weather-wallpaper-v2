'use client'

import Link from 'next/link'
import { useApp } from '@/lib/context'
import Header from './Header'
import SpotCard from './SpotCard'

export default function Dashboard() {
  const { spots, loadingSpots } = useApp()

  return (
    <div className="min-h-screen">
      <Header />

      <main className="max-w-lg mx-auto p-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold text-white">Mes spots</h1>
          <Link
            href="/add"
            className="px-4 py-2 bg-[#7dd3fc] text-[#0d1b2a] text-sm font-medium rounded-lg hover:bg-[#67c7f5] transition-colors"
          >
            + Ajouter
          </Link>
        </div>

        {loadingSpots ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#7dd3fc] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : spots.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📍</div>
            <h2 className="text-lg font-medium text-white mb-2">
              Aucun spot enregistré
            </h2>
            <p className="text-gray-400 mb-6">
              Ajoutez votre premier lieu pour voir les conditions météo adaptées à votre sport.
            </p>
            <Link
              href="/add"
              className="inline-block px-6 py-3 bg-[#7dd3fc] text-[#0d1b2a] font-semibold rounded-xl hover:bg-[#67c7f5] transition-colors"
            >
              Ajouter un spot
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {spots.map((spot) => (
              <SpotCard key={spot.id} spot={spot} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
