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
        // Create a default profile if none exists
        const { data: newProfile, error: createError } = await supabase
          .from("profiles")
          .insert({
            id: userId,
            name: "New User",
            avatar_url: null,
          })
          .select()
          .single()

        if (createError) {
          console.error("Error creating default profile:", createError)
          return null
        }

        console.log("Created default profile:", newProfile)
        return newProfile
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

  // Sign up function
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

      // Step 2: Create a profile for the new user
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: data.user.id,
          name: name,
          avatar_url: null,
        })
        .select()
        .single()

      if (profileError) {
        console.error("Profile creation error:", profileError)
        throw profileError
      }

      console.log("Profile created:", profileData)

      // Step 3: Create a default household for the new user
      const { data: household, error: householdError } = await supabase
        .from("households")
        .insert({
          name: `${name}'s Household`,
          created_by: data.user.id,
        })
        .select()
        .single()

      if (householdError) {
        console.error("Household creation error:", householdError)
        throw householdError
      }

      console.log("Household created:", household)

      // Step 4: Add the user as the owner of the household
      const { data: memberData, error: memberError } = await supabase
        .from("household_members")
        .insert({
          household_id: household.id,
          user_id: data.user.id,
          role: "owner",
          status: "active",
        })
        .select()
        .single()

      if (memberError) {
        console.error("Household member creation error:", memberError)
        throw memberError
      }

      console.log("Household member created:", memberData)

      // Step 5: Add default categories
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

      const { data: categoriesData, error: categoriesError } = await supabase
        .from("categories")
        .insert(defaultCategories)
        .select()

      if (categoriesError) {
        console.error("Categories creation error:", categoriesError)
        throw categoriesError
      }

      console.log("Default categories created:", categoriesData.length)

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
