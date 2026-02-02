import { fr } from './fr'
import { en } from './en'
import { de } from './de'
import { es } from './es'
import { it } from './it'

export type Lang = 'fr' | 'en' | 'de' | 'es' | 'it'

const translations: Record<Lang, Record<string, string>> = { fr, en, de, es, it }

export function t(lang: Lang, key: string): string {
  return translations[lang]?.[key] || translations['en'][key] || key
}

export function isValidLang(lang: string): lang is Lang {
  return ['fr', 'en', 'de', 'es', 'it'].includes(lang)
}
