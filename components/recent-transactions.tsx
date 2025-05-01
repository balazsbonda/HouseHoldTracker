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
  category: {
    name: string
  } | null
  profiles: {
    name: string
  }
}

export function RecentTransactions() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user) return

      try {
        setIsLoading(true)

        // Use the RPC function to get the household ID
        const { data: householdId, error: householdError } = await supabase.rpc("get_user_household_id", {
          user_id_param: user.id,
        })

        if (householdError) {
          console.error("Error fetching household:", householdError)
          return
        }

        if (!householdId) return

        // Get recent transactions for the household
        const { data, error } = await supabase
          .from("transactions")
          .select(`
            id,
            description,
            amount,
            transaction_date,
            category:category_id(name),
            profiles:created_by(name)
          `)
          .eq("household_id", householdId)
          .order("transaction_date", { ascending: false })
          .limit(5)

        if (error) {
          console.error("Error fetching transactions:", error)
          return
        }

        if (data) {
          setTransactions(data)
        }
      } catch (error) {
        console.error("Error fetching transactions:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (user) {
      fetchTransactions()
    }
  }, [user])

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
                {transaction.category?.name || "Uncategorized"}
              </Badge>
            </TableCell>
            <TableCell className={transaction.amount > 0 ? "text-green-600" : "text-red-600"}>
              <div className="flex items-center">
                {transaction.amount > 0 ? (
                  <ArrowUpIcon className="mr-1 h-4 w-4 text-green-600" />
                ) : (
                  <ArrowDownIcon className="mr-1 h-4 w-4 text-red-600" />
                )}
                ${Math.abs(transaction.amount).toFixed(2)}
              </div>
            </TableCell>
            <TableCell>{transaction.profiles?.name || "Unknown"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
