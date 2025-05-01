"use client"

import { useEffect, useState } from "react"
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

interface MonthlyData {
  name: string
  income: number
  expenses: number
}

export function Overview() {
  const { user } = useAuth()
  const [data, setData] = useState<MonthlyData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchMonthlyData = async () => {
      if (!user) return

      try {
        setIsLoading(true)
        setError(null)

        // Get the user's household
        const { data: householdMember, error: householdError } = await supabase
          .from("household_members")
          .select("household_id")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single()

        if (householdError) {
          console.error("Error fetching household:", householdError)
          setError("Could not fetch household data")
          return
        }

        if (!householdMember) {
          setError("No household found")
          setIsLoading(false)
          return
        }

        // Get the last 8 months of data
        const months = []
        const today = new Date()
        for (let i = 7; i >= 0; i--) {
          const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
          months.push({
            name: date.toLocaleString("default", { month: "short" }),
            year: date.getFullYear(),
            month: date.getMonth() + 1,
            startDate: new Date(date.getFullYear(), date.getMonth(), 1).toISOString(),
            endDate: new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString(),
          })
        }

        // Get transactions for each month
        const monthlyData = await Promise.all(
          months.map(async (month) => {
            const { data: transactions, error: txError } = await supabase
              .from("transactions")
              .select("amount")
              .eq("household_id", householdMember.household_id)
              .gte("transaction_date", month.startDate)
              .lte("transaction_date", month.endDate)

            if (txError) {
              console.error(`Error fetching transactions for ${month.name}:`, txError)
              return {
                name: month.name,
                income: 0,
                expenses: 0,
              }
            }

            if (!transactions) {
              return {
                name: month.name,
                income: 0,
                expenses: 0,
              }
            }

            const income = transactions.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0)

            const expenses = transactions.filter((t) => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0)

            return {
              name: month.name,
              income,
              expenses,
            }
          }),
        )

        setData(monthlyData)
      } catch (err: any) {
        console.error("Error fetching monthly data:", err)
        setError(err.message || "Failed to load chart data")
      } finally {
        setIsLoading(false)
      }
    }

    if (user) {
      fetchMonthlyData()
    }
  }, [user])

  if (isLoading) {
    return <div className="flex justify-center items-center h-[350px]">Loading chart data...</div>
  }

  if (error) {
    return <div className="flex justify-center items-center h-[350px] text-red-500">Error: {error}</div>
  }

  if (data.length === 0) {
    return (
      <div className="flex justify-center items-center h-[350px] text-muted-foreground">
        No data available. Add transactions to see your monthly overview.
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
