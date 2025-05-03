"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useRouter, usePathname } from "next/navigation"
import type { Session, User } from "@supabase/supabase-js"

import { supabase } from "@/lib/supabase"

// Define the Profile type
interface Profile {
  id: string
  name: string
  avatar_url: string | null
}

// Define the AuthContext type
interface AuthContextType {
  user: User | null
  profile: Profile | null
  session: Session | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signOut: () => Promise<void>
  isLoading: boolean
  refreshProfile: () => Promise<void>
  refreshSession: () => Promise<void>
}

// Create the AuthContext
const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Create a hook to use the AuthContext
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

// Create the AuthProvider component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  // Function to fetch user profile
  const fetchProfile = async (userId: string) => {
    try {
      console.log("Fetching profile for user:", userId)

      // Modified to handle the case where a profile might not exist
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle() // Use maybeSingle instead of single to avoid errors when no profile exists

      if (error) {
        console.error("Error fetching profile:", error)
        return null
      }

      if (!data) {
        console.log("No profile found for user:", userId)
        return null
      }

      console.log("Found profile:", data)
      return data
    } catch (error) {
      console.error("Exception fetching profile:", error)
      return null
    }
  }

  // Function to refresh profile data
  const refreshProfile = async () => {
    if (!user) return

    const profileData = await fetchProfile(user.id)
    if (profileData) {
      setProfile(profileData)
    }
  }

  // Function to refresh session
  const refreshSession = async () => {
    try {
      console.log("Refreshing session...")
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      if (error) {
        console.error("Error refreshing session:", error)
        return
      }

      if (session) {
        console.log("Session refreshed successfully:", session.user.email)
        setSession(session)
        setUser(session.user)

        // Also refresh profile
        const profileData = await fetchProfile(session.user.id)
        if (profileData) {
          setProfile(profileData)
        }
      } else {
        console.log("No session found during refresh")
        setSession(null)
        setUser(null)
        setProfile(null)
      }
    } catch (error) {
      console.error("Exception refreshing session:", error)
    }
  }

  // Check if user is logged in on mount and set up auth listener
  useEffect(() => {
    const initializeAuth = async () => {
      setIsLoading(true)

      // Get initial session
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session) {
        console.log("Initial session found:", session.user.email)
        setSession(session)
        setUser(session.user)

        const profileData = await fetchProfile(session.user.id)
        setProfile(profileData)
      } else {
        console.log("No initial session found")
      }

      setIsLoading(false)
    }

    initializeAuth()

    // Set up auth listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("Auth state changed:", event, session?.user?.email)

      setSession(session)
      setUser(session?.user ?? null)

      if (session?.user) {
        const profileData = await fetchProfile(session.user.id)
        setProfile(profileData)
      } else {
        setProfile(null)
      }
    })

    // Add visibility change listener to refresh session when tab becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        console.log("Tab became visible, refreshing session...")
        refreshSession()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      subscription.unsubscribe()
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [])

  // Redirect based on auth status
  useEffect(() => {
    if (!isLoading) {
      const isAuthRoute = pathname?.startsWith("/auth")

      if (!user && !isAuthRoute && pathname !== "/") {
        router.push("/auth/login")
      } else if (user && isAuthRoute) {
        router.push("/")
      }
    }
  }, [user, isLoading, pathname, router])

  // Sign in function
  const signIn = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      console.log("Attempting to sign in:", email)
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        console.error("Sign in error:", error)
        throw error
      }

      console.log("Sign in successful:", data.user?.email)

      // Ensure profile exists after sign in
      if (data.user) {
        await fetchProfile(data.user.id)
      }

      return
    } catch (error) {
      console.error("Error signing in:", error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // Sign up function - FIXED to use API route
  const signUp = async (email: string, password: string, name: string) => {
    setIsLoading(true)
    try {
      console.log("Attempting to sign up:", email)

      // Step 1: Create the auth user
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      })

      if (error) {
        console.error("Sign up error:", error)
        throw error
      }

      if (!data.user) {
        throw new Error("User creation failed")
      }

      console.log("Auth user created:", data.user.id)

      // Wait for the auth user to be fully created
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Step 2: Call our API to set up the user's profile, household, etc.
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: data.user.id,
          name: name,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to complete registration")
      }

      const result = await response.json()
      console.log("Registration completed successfully:", result)

      return data
    } catch (error) {
      console.error("Error signing up:", error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // Sign out function
  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      // Clear state
      setUser(null)
      setProfile(null)
      setSession(null)

      router.push("/auth/login")
    } catch (error) {
      console.error("Error signing out:", error)
      throw error
    }
  }

  // Provide the auth context
  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        signIn,
        signUp,
        signOut,
        isLoading,
        refreshProfile,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
