"use client"

import { useEffect, useState } from "react"
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

interface Transaction {
  id: string
  description: string
  amount: number
  transaction_date: string
  category_id: string | null
  category_name: string | null
  created_by: string
  creator_name: string | null
}

export function RecentTransactions() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user) return

      try {
        setIsLoading(true)
        setError(null)

        console.log("Fetching recent transactions for user:", user.id)

        // Use the RPC function to get the household ID
        const { data: householdId, error: householdError } = await supabase.rpc("get_user_household_id", {
          user_id_param: user.id,
        })

        if (householdError) {
          console.error("Error fetching household:", householdError)
          setError("Could not fetch household data")
          return
        }

        if (!householdId) {
          console.error("No household found for user")
          setError("No household found")
          setIsLoading(false)
          return
        }

        console.log("Found household ID:", householdId)

        // Fetch transactions with a simpler query
        const { data: transactionsData, error: transactionsError } = await supabase
          .from("transactions")
          .select(`
            id,
            description,
            amount,
            transaction_date,
            category_id,
            created_by
          `)
          .eq("household_id", householdId)
          .order("transaction_date", { ascending: false })
          .limit(5)

        if (transactionsError) {
          console.error("Error fetching transactions:", transactionsError)
          setError("Could not fetch transactions")
          return
        }

        if (!transactionsData || transactionsData.length === 0) {
          console.log("No recent transactions found")
          setTransactions([])
          setIsLoading(false)
          return
        }

        console.log("Fetched recent transactions:", transactionsData.length)

        // Get category names
        const categoryIds = transactionsData.map((t) => t.category_id).filter((id) => id !== null) as string[]

        const { data: categoryDetails } = await supabase
          .from("categories")
          .select("id, name")
          .in("id", categoryIds.length > 0 ? categoryIds : ["00000000-0000-0000-0000-000000000000"])

        const categoryMap = new Map()
        if (categoryDetails) {
          categoryDetails.forEach((cat) => {
            categoryMap.set(cat.id, cat.name)
          })
        }

        // Get creator names
        const creatorIds = [...new Set(transactionsData.map((t) => t.created_by))]

        const { data: creatorDetails } = await supabase.from("profiles").select("id, name").in("id", creatorIds)

        const creatorMap = new Map()
        if (creatorDetails) {
          creatorDetails.forEach((profile) => {
            creatorMap.set(profile.id, profile.name)
          })
        }

        // Combine the data
        const enrichedTransactions = transactionsData.map((transaction) => ({
          ...transaction,
          category_name: transaction.category_id ? categoryMap.get(transaction.category_id) : null,
          creator_name: creatorMap.get(transaction.created_by) || "Unknown",
        }))

        setTransactions(enrichedTransactions)
      } catch (error: any) {
        console.error("Error fetching transactions:", error)
        setError(error.message || "An error occurred while fetching transactions")
      } finally {
        setIsLoading(false)
      }
    }

    if (user) {
      fetchTransactions()
    }
  }, [user])

  if (error) {
    return <div className="text-center py-4 text-red-500">Error: {error}</div>
  }

  if (isLoading) {
    return <div className="text-center py-4">Loading transactions...</div>
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        No transactions found. Add your first transaction to get started.
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Added By</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((transaction) => (
          <TableRow key={transaction.id}>
            <TableCell className="font-medium">{new Date(transaction.transaction_date).toLocaleDateString()}</TableCell>
            <TableCell>{transaction.description}</TableCell>
            <TableCell>
              <Badge variant={transaction.amount > 0 ? "outline" : "secondary"}>
                {transaction.category_name || "Uncategorized"}
              </Badge>
            </TableCell>
            <TableCell className={transaction.amount > 0 ? "text-green-600" : "text-red-600"}>
              <div className="flex items-center">
                {transaction.amount > 0 ? (
                  <ArrowUpIcon className="mr-1 h-4 w-4 text-green-600" />
                ) : (
                  <ArrowDownIcon className="mr-1 h-4 w-4 text-red-600" />
                )}
                ${Math.abs(Number(transaction.amount)).toFixed(2)}
              </div>
            </TableCell>
            <TableCell>{transaction.creator_name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
