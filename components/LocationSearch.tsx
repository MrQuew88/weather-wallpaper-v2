'use client'

import { useState, useEffect, useRef } from 'react'

export interface LocationResult {
  name: string
  latitude: number
  longitude: number
  admin1?: string
  country: string
}

interface LocationSearchProps {
  onSelect: (location: LocationResult) => void
  placeholder?: string
}

export default function LocationSearch({ onSelect, placeholder = 'Rechercher un lieu...' }: LocationSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LocationResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (query.length < 2) {
      setResults([])
      return
    }

    const timer = setTimeout(async () => {
      setIsLoading(true)
      try {
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=fr&format=json`
        )
        const data = await response.json()
        setResults(data.results || [])
        setShowResults(true)
      } catch (error) {
        console.error('Search error:', error)
        setResults([])
      } finally {
        setIsLoading(false)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [query])

  const handleSelect = (location: LocationResult) => {
    onSelect(location)
    setQuery(location.name)
    setShowResults(false)
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          placeholder={placeholder}
          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#7dd3fc] transition-colors"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {showResults && results.length > 0 && (
        <ul className="absolute z-10 mt-2 w-full bg-[#1a2744] border border-white/10 rounded-xl overflow-hidden shadow-xl">
          {results.map((result, i) => (
            <li key={i}>
              <button
                onClick={() => handleSelect(result)}
                className="w-full px-4 py-3 text-left hover:bg-white/5 transition-colors"
              >
                <div className="text-white font-medium">{result.name}</div>
                <div className="text-sm text-gray-400">
                  {result.admin1 && `${result.admin1}, `}{result.country}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
