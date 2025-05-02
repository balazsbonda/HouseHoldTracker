"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PlusCircle } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Overview } from "@/components/overview"
import { RecentTransactions } from "@/components/recent-transactions"
import { CategoryDistribution } from "@/components/category-distribution"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

// Define the summary type
interface FinancialSummary {
  balance: number
  income: number
  expenses: number
  savingsRate: number
}

export default function Home() {
  const router = useRouter()
  const { user, profile, isLoading } = useAuth()
  const [summary, setSummary] = useState<FinancialSummary>({
    balance: 0,
    income: 0,
    expenses: 0,
    savingsRate: 0,
  })
  const [isDataLoading, setIsDataLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchFinancialSummary = async () => {
      if (!user) return

      setIsDataLoading(true)
      setError(null)

      try {
        // First, get the user's profile to ensure it exists
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", user.id)
          .single()

        if (profileError) {
          console.error("Error fetching profile:", profileError)
          setError("Could not fetch profile data")
          return
        }

        // Use a direct query with the user ID to avoid complex policy evaluation
        // This bypasses the problematic policy by using a simpler query
        const { data: householdData, error: householdError } = await supabase.rpc("get_user_household_id", {
          user_id_param: user.id,
        })

        if (householdError) {
          console.error("Error fetching household:", householdError)
          setError("Could not fetch household data. Please check the database functions.")
          return
        }

        if (!householdData) {
          setError("No household found")
          setIsDataLoading(false)
          return
        }

        const householdId = householdData

        // Get transactions for the household for the current month
        const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
        const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString()

        const { data: transactions, error: txError } = await supabase
          .from("transactions")
          .select("amount")
          .eq("household_id", householdId)
          .gte("transaction_date", startOfMonth)
          .lte("transaction_date", endOfMonth)

        if (txError) {
          console.error("Error fetching transactions:", txError)
          setError("Could not fetch transaction data")
          return
        }

        if (!transactions || transactions.length === 0) {
          setSummary({
            balance: 0,
            income: 0,
            expenses: 0,
            savingsRate: 0,
          })
          setIsDataLoading(false)
          return
        }

        // Calculate summary
        const income = transactions.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0)
        const expenses = transactions.filter((t) => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0)
        const balance = income - expenses
        const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0

        setSummary({
          balance,
          income,
          expenses,
          savingsRate,
        })
      } catch (err: any) {
        console.error("Error fetching financial summary:", err)
        setError(err.message || "Failed to load financial data")
      } finally {
        setIsDataLoading(false)
      }
    }

    if (user && !isLoading) {
      fetchFinancialSummary()
    }
  }, [user, isLoading])

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>
  }

  if (!user || !profile) {
    return null // Will redirect to login
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Welcome, {profile.name}</h2>
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => window.location.reload()}>
              Refresh Data
            </Button>
            <Link href="/transactions/new">
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Transaction
              </Button>
            </Link>
          </div>
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-md p-4 mb-4">
            Error loading data: {error}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            </CardHeader>
            <CardContent>
              {isDataLoading ? (
                <div className="h-6 bg-gray-200 animate-pulse rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">${summary.balance.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">Current month balance</p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Income</CardTitle>
            </CardHeader>
            <CardContent>
              {isDataLoading ? (
                <div className="h-6 bg-gray-200 animate-pulse rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">${summary.income.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">Current month income</p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              {isDataLoading ? (
                <div className="h-6 bg-gray-200 animate-pulse rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">${summary.expenses.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">Current month expenses</p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
            </CardHeader>
            <CardContent>
              {isDataLoading ? (
                <div className="h-6 bg-gray-200 animate-pulse rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{summary.savingsRate.toFixed(1)}%</div>
                  <p className="text-xs text-muted-foreground">Current month savings rate</p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Overview</CardTitle>
              <CardDescription>Monthly income and expenses for your household</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <Overview />
            </CardContent>
          </Card>
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Category Distribution</CardTitle>
              <CardDescription>How your expenses are distributed by category</CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryDistribution />
            </CardContent>
          </Card>
        </div>
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Your household's most recent financial activities</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentTransactions />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
