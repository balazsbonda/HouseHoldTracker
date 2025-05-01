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

  // Check if user is logged in on mount and set up auth listener
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)
      setUser(session?.user ?? null)

      if (session?.user) {
        const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single()

        setProfile(data)
      } else {
        setProfile(null)
      }

      setIsLoading(false)
    })

    // Initial session check
    const initializeAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session) {
        setSession(session)
        setUser(session.user)

        const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single()

        setProfile(data)
      }

      setIsLoading(false)
    }

    initializeAuth()

    return () => {
      subscription.unsubscribe()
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
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error
    } catch (error) {
      console.error("Error signing in:", error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // Sign up function
  const signUp = async (email: string, password: string, name: string) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        // Create a profile for the new user
        const { error: profileError } = await supabase.from("profiles").insert({
          id: data.user.id,
          name,
        })

        if (profileError) throw profileError

        // Create a default household for the new user
        const { data: household, error: householdError } = await supabase
          .from("households")
          .insert({
            name: `${name}'s Household`,
            created_by: data.user.id,
          })
          .select()
          .single()

        if (householdError) throw householdError

        // Add the user as the owner of the household
        const { error: memberError } = await supabase.from("household_members").insert({
          household_id: household.id,
          user_id: data.user.id,
          role: "owner",
          status: "active",
        })

        if (memberError) throw memberError

        // Add default categories
        const defaultCategories = [
          { name: "Groceries", type: "expense", household_id: household.id },
          { name: "Utilities", type: "expense", household_id: household.id },
          { name: "Rent/Mortgage", type: "expense", household_id: household.id },
          { name: "Entertainment", type: "expense", household_id: household.id },
          { name: "Dining Out", type: "expense", household_id: household.id },
          { name: "Transportation", type: "expense", household_id: household.id },
          { name: "Healthcare", type: "expense", household_id: household.id },
          { name: "Shopping", type: "expense", household_id: household.id },
          { name: "Salary/Wages", type: "income", household_id: household.id },
          { name: "Bonus", type: "income", household_id: household.id },
          { name: "Interest", type: "income", household_id: household.id },
          { name: "Gifts", type: "income", household_id: household.id },
        ]

        const { error: categoriesError } = await supabase.from("categories").insert(defaultCategories)

        if (categoriesError) throw categoriesError
      }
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
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
