"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import type { User, Session } from "@supabase/supabase-js"

interface SessionContextType {
  user: User | null
  session: Session | null
  isLoading: boolean
  isGuest: boolean
  enableGuest: () => void
  signOut: () => Promise<void>
}

const SessionContext = createContext<SessionContextType | undefined>(undefined)

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const getSession = async () => {
      // Check for guest mode
      const isGuestModeEnabled = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_GUEST_MODE === 'true';
      if (isGuestModeEnabled && typeof window !== 'undefined' && sessionStorage.getItem('finding_ai_guest') === 'true') {
        setIsGuest(true)
        setUser({ id: 'guest-123', email: 'guest@example.com', aud: 'authenticated', created_at: new Date().toISOString(), role: 'authenticated', app_metadata: {}, user_metadata: {} } as User)
        setIsLoading(false)
        return
      }

      const { data: { session } } = await supabase.auth.getSession()
      setSession(session)
      if (!isGuest) {
        setUser(session?.user ?? null)
      }
      setIsLoading(false)
    }

    getSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session)
        if (typeof window !== 'undefined' && sessionStorage.getItem('finding_ai_guest') === 'true') {
          return // Let guest stay guest
        }
        setUser(session?.user ?? null)
        setIsLoading(false)
        if (event === "SIGNED_OUT") {
          router.replace("/login")
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [router, isGuest])

  const enableGuest = () => {
    const isGuestModeEnabled = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_GUEST_MODE === 'true';
    if (!isGuestModeEnabled) return;
    
    sessionStorage.setItem('finding_ai_guest', 'true')
    setIsGuest(true)
    setUser({ id: 'guest-123', email: 'guest@example.com', aud: 'authenticated', created_at: new Date().toISOString(), role: 'authenticated', app_metadata: {}, user_metadata: {} } as User)
    router.replace("/dashboard")
  }

  const signOut = async () => {
    if (isGuest) {
      sessionStorage.removeItem('finding_ai_guest')
      setIsGuest(false)
      setUser(null)
      router.replace("/login")
      return
    }
    await supabase.auth.signOut()
    router.replace("/login")
  }

  return (
    <SessionContext.Provider value={{ user, session, isLoading, isGuest, enableGuest, signOut }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (context === undefined) {
    throw new Error("useSession must be used within a SessionProvider")
  }
  return context
}
