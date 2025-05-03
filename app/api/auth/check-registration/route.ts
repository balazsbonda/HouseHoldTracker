import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"
import type { Database } from "@/types/supabase"

// Create a Supabase admin client with the service role key
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

export async function POST(request: Request) {
  try {
    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    // Check profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()

    // Check household where user is creator
    const { data: createdHousehold, error: createdHouseholdError } = await supabaseAdmin
      .from("households")
      .select("*")
      .eq("created_by", userId)
      .maybeSingle()

    // Check household membership
    const { data: householdMembership, error: membershipError } = await supabaseAdmin
      .from("household_members")
      .select("*, households:household_id(*)")
      .eq("user_id", userId)
      .maybeSingle()

    // Check categories if household exists
    let categories = null
    let categoriesError = null
    if (householdMembership) {
      const result = await supabaseAdmin
        .from("categories")
        .select("*")
        .eq("household_id", householdMembership.household_id)
        .order("name")

      categories = result.data
      categoriesError = result.error
    }

    return NextResponse.json({
      profile: {
        exists: !!profile,
        data: profile,
        error: profileError,
      },
      createdHousehold: {
        exists: !!createdHousehold,
        data: createdHousehold,
        error: createdHouseholdError,
      },
      householdMembership: {
        exists: !!householdMembership,
        data: householdMembership,
        error: membershipError,
      },
      categories: {
        exists: !!categories && categories.length > 0,
        count: categories ? categories.length : 0,
        error: categoriesError,
      },
      summary: {
        isComplete: !!profile && !!householdMembership && !!categories && categories.length > 0,
        missingComponents: [
          !profile ? "Profile" : null,
          !householdMembership ? "Household Membership" : null,
          !categories || categories.length === 0 ? "Categories" : null,
        ].filter(Boolean),
      },
    })
  } catch (error: any) {
    console.error("Error in check registration API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
