import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// Create a single supabase client for the entire application
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Add persistence to localStorage
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    storageKey: "finance-tracker-auth",
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

// Add this function to help debug Supabase issues
export async function checkSupabaseConnection() {
  try {
    const { data, error } = await supabase.from("profiles").select("count").limit(1)

    if (error) {
      console.error("Supabase connection error:", error)
      return { success: false, error }
    }

    console.log("Supabase connection successful:", data)
    return { success: true, data }
  } catch (e) {
    console.error("Supabase connection exception:", e)
    return { success: false, error: e }
  }
}
