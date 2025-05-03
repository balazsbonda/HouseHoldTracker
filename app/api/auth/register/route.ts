import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"
import type { Database } from "@/types/supabase"

// Create a Supabase admin client with the service role key
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey)

export async function POST(request: Request) {
  try {
    const { userId, name } = await request.json()

    if (!userId || !name) {
      return NextResponse.json({ error: "User ID and name are required" }, { status: 400 })
    }

    console.log("Creating profile for user:", userId)

    // Step 1: Create a profile for the user
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: userId,
        name: name,
        avatar_url: null,
      })
      .select()
      .single()

    if (profileError) {
      console.error("Profile creation error:", profileError)
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    console.log("Profile created:", profileData)

    // Step 2: Create a default household for the user
    const { data: household, error: householdError } = await supabaseAdmin
      .from("households")
      .insert({
        name: `${name}'s Household`,
        created_by: userId,
      })
      .select()
      .single()

    if (householdError) {
      console.error("Household creation error:", householdError)
      return NextResponse.json({ error: householdError.message }, { status: 500 })
    }

    console.log("Household created:", household)

    // Step 3: Add the user as the owner of the household
    const { data: memberData, error: memberError } = await supabaseAdmin
      .from("household_members")
      .insert({
        household_id: household.id,
        user_id: userId,
        role: "owner",
        status: "active",
      })
      .select()
      .single()

    if (memberError) {
      console.error("Household member creation error:", memberError)
      return NextResponse.json({ error: memberError.message }, { status: 500 })
    }

    console.log("Household member created:", memberData)

    // Step 4: Add default categories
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

    const { data: categoriesData, error: categoriesError } = await supabaseAdmin
      .from("categories")
      .insert(defaultCategories)
      .select()

    if (categoriesError) {
      console.error("Categories creation error:", categoriesError)
      return NextResponse.json({ error: categoriesError.message }, { status: 500 })
    }

    console.log("Default categories created:", categoriesData.length)

    return NextResponse.json({
      success: true,
      profile: profileData,
      household: household,
      member: memberData,
      categoriesCount: categoriesData.length,
    })
  } catch (error: any) {
    console.error("Error in registration API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
