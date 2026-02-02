'use client'

import Link from 'next/link'
import { getSportIcon } from './SportSelector'
import type { Spot } from '@/lib/supabase'

interface SpotCardProps {
  spot: Spot
  activityScore?: number
  activityLabel?: string
}

export default function SpotCard({ spot, activityScore, activityLabel }: SpotCardProps) {
  return (
    <Link
      href={`/spot/${spot.id}`}
      className="block bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 transition-colors"
    >
      <div className="flex items-start gap-3">
        <div className="text-3xl">{getSportIcon(spot.sport)}</div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white truncate">{spot.name}</h3>
          {spot.region && (
            <p className="text-sm text-gray-400 truncate">{spot.region}</p>
          )}

          {activityScore !== undefined && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <span
                    key={i}
                    className={`text-xs ${i <= activityScore ? 'text-yellow-400' : 'text-gray-600'}`}
                  >
                    ★
                  </span>
                ))}
              </div>
              {activityLabel && (
                <span className="text-xs text-gray-400">{activityLabel}</span>
              )}
            </div>
          )}
        </div>
        <div className="text-gray-500">→</div>
      </div>
    </Link>
  )
}
