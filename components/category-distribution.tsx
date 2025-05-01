"use client"

import { useEffect, useState } from "react"
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

interface CategoryData {
  name: string
  value: number
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d", "#ffc658", "#8dd1e1"]

export function CategoryDistribution() {
  const { user } = useAuth()
  const [data, setData] = useState<CategoryData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchCategoryData = async () => {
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

        // Get categories for the household
        const { data: categories, error: categoriesError } = await supabase
          .from("categories")
          .select("id, name")
          .eq("household_id", householdMember.household_id)
          .eq("type", "expense")

        if (categoriesError) {
          console.error("Error fetching categories:", categoriesError)
          setError("Could not fetch categories")
          return
        }

        if (!categories || categories.length === 0) {
          setIsLoading(false)
          return
        }

        // Get transactions for the current month
        const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
        const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString()

        const { data: transactions, error: txError } = await supabase
          .from("transactions")
          .select("amount, category_id")
          .eq("household_id", householdMember.household_id)
          .lt("amount", 0) // Only expenses
          .gte("transaction_date", startOfMonth)
          .lte("transaction_date", endOfMonth)

        if (txError) {
          console.error("Error fetching transactions:", txError)
          setError("Could not fetch transaction data")
          return
        }

        if (!transactions || transactions.length === 0) {
          setIsLoading(false)
          return
        }

        // Calculate total for each category
        const categoryTotals = categories
          .map((category) => {
            const categoryTransactions = transactions.filter((t) => t.category_id === category.id)
            const total = categoryTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0)

            return {
              name: category.name,
              value: total,
            }
          })
          .filter((c) => c.value > 0) // Only include categories with transactions

        // Add "Uncategorized" if there are transactions without a category
        const uncategorizedTransactions = transactions.filter((t) => !t.category_id)
        if (uncategorizedTransactions.length > 0) {
          const uncategorizedTotal = uncategorizedTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0)
          categoryTotals.push({
            name: "Uncategorized",
            value: uncategorizedTotal,
          })
        }

        setData(categoryTotals)
      } catch (err: any) {
        console.error("Error fetching category data:", err)
        setError(err.message || "Failed to load chart data")
      } finally {
        setIsLoading(false)
      }
    }

    if (user) {
      fetchCategoryData()
    }
  }, [user])

  if (isLoading) {
    return <div className="flex justify-center items-center h-[300px]">Loading chart data...</div>
  }

  if (error) {
    return <div className="flex justify-center items-center h-[300px] text-red-500">Error: {error}</div>
  }

  if (data.length === 0) {
    return (
      <div className="flex justify-center items-center h-[300px] text-muted-foreground">
        No expense data available. Add transactions to see your category distribution.
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}
