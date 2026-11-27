"use client"

import React, { createContext, useContext, useState } from "react"

export interface Preferences {
  currency: string
  locale: string
  theme: string
  defaultType: string
  user?: {
    id: string
    email: string
    name: string | null
  } | null
}

interface PreferencesContextProps {
  preferences: Preferences
  updatePreferences: (newPrefs: Partial<Preferences>) => void
}

const PreferencesContext = createContext<PreferencesContextProps | undefined>(undefined)

export function PreferencesProvider({
  children,
  initialPreferences,
}: {
  children: React.ReactNode
  initialPreferences: Preferences
}) {
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences)

  const updatePreferences = (newPrefs: Partial<Preferences>) => {
    setPreferences((prev) => ({ ...prev, ...newPrefs }))
  }

  return (
    <PreferencesContext.Provider value={{ preferences, updatePreferences }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const context = useContext(PreferencesContext)
  if (!context) {
    return {
      preferences: {
        currency: "USD",
        locale: "en-US",
        theme: "system",
        defaultType: "expense",
        user: null,
      },
      updatePreferences: () => {},
    }
  }
  return context
}
