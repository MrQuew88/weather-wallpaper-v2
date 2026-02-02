'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase, type Spot } from './supabase'
import type { Lang } from './i18n'

interface AppContextType {
  // Spots
  spots: Spot[]
  loadingSpots: boolean
  refreshSpots: () => Promise<void>
  addSpot: (spot: Omit<Spot, 'id' | 'created_at'>) => Promise<Spot | null>
  updateSpot: (id: string, updates: Partial<Spot>) => Promise<boolean>
  deleteSpot: (id: string) => Promise<boolean>

  // Language
  lang: Lang
  setLang: (lang: Lang) => void

  // Onboarding
  onboardingDone: boolean
  completeOnboarding: () => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [spots, setSpots] = useState<Spot[]>([])
  const [loadingSpots, setLoadingSpots] = useState(true)
  const [lang, setLangState] = useState<Lang>('fr')
  const [onboardingDone, setOnboardingDone] = useState(true) // Default true to avoid flash

  // Load initial state from localStorage
  useEffect(() => {
    const savedLang = localStorage.getItem('lang') as Lang | null
    if (savedLang && ['fr', 'en', 'de', 'es', 'it'].includes(savedLang)) {
      setLangState(savedLang)
    }

    const savedOnboarding = localStorage.getItem('onboardingDone')
    setOnboardingDone(savedOnboarding === 'true')
  }, [])

  // Load spots from Supabase
  const refreshSpots = async () => {
    setLoadingSpots(true)
    try {
      const { data, error } = await supabase
        .from('spots')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setSpots(data || [])
    } catch (error) {
      console.error('Error loading spots:', error)
    } finally {
      setLoadingSpots(false)
    }
  }

  useEffect(() => {
    refreshSpots()
  }, [])

  // Add spot
  const addSpot = async (spot: Omit<Spot, 'id' | 'created_at'>): Promise<Spot | null> => {
    try {
      const { data, error } = await supabase
        .from('spots')
        .insert([spot])
        .select()
        .single()

      if (error) throw error
      setSpots(prev => [data, ...prev])
      return data
    } catch (error) {
      console.error('Error adding spot:', error)
      return null
    }
  }

  // Update spot
  const updateSpot = async (id: string, updates: Partial<Spot>): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('spots')
        .update(updates)
        .eq('id', id)

      if (error) throw error
      setSpots(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s))
      return true
    } catch (error) {
      console.error('Error updating spot:', error)
      return false
    }
  }

  // Delete spot
  const deleteSpot = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('spots')
        .delete()
        .eq('id', id)

      if (error) throw error
      setSpots(prev => prev.filter(s => s.id !== id))
      return true
    } catch (error) {
      console.error('Error deleting spot:', error)
      return false
    }
  }

  // Language
  const setLang = (newLang: Lang) => {
    setLangState(newLang)
    localStorage.setItem('lang', newLang)
  }

  // Onboarding
  const completeOnboarding = () => {
    setOnboardingDone(true)
    localStorage.setItem('onboardingDone', 'true')
  }

  return (
    <AppContext.Provider value={{
      spots,
      loadingSpots,
      refreshSpots,
      addSpot,
      updateSpot,
      deleteSpot,
      lang,
      setLang,
      onboardingDone,
      completeOnboarding,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}
