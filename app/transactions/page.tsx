"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ArrowDownIcon, ArrowUpIcon, PlusCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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

export default function TransactionsPage() {
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState("all")

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return

      try {
        setIsLoading(true)

        // Get user's household
        const { data: householdMember, error: householdError } = await supabase
          .from("household_members")
          .select("household_id")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single()

        if (householdError) {
          console.error("Error fetching household:", householdError)
          return
        }

        if (!householdMember) {
          setIsLoading(false)
          return
        }

        // Fetch categories for filter dropdown
        const { data: categoriesData } = await supabase
          .from("categories")
          .select("id, name")
          .eq("household_id", householdMember.household_id)
          .order("name")

        if (categoriesData) {
          setCategories(categoriesData)
        }

        // Fetch transactions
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
          .eq("household_id", householdMember.household_id)
          .order("transaction_date", { ascending: false })

        if (error) {
          console.error("Error fetching transactions:", error)
          return
        }

        if (data) {
          console.log("Fetched transactions:", data)
          setTransactions(data)
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [user])

  // Filter transactions based on search and filters
  const filteredTransactions = transactions.filter((transaction) => {
    // Search filter
    const matchesSearch =
      transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.category?.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.profiles?.name || "").toLowerCase().includes(searchTerm.toLowerCase())

    // Type filter
    const matchesType =
      typeFilter === "all" ||
      (typeFilter === "expense" && transaction.amount < 0) ||
      (typeFilter === "income" && transaction.amount > 0)

    // Category filter
    const matchesCategory = categoryFilter === "all" || transaction.category?.name === categoryFilter

    // Date filter
    let matchesDate = true
    const txDate = new Date(transaction.transaction_date)
    const today = new Date()

    if (dateFilter === "this-month") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      matchesDate = txDate >= startOfMonth
    } else if (dateFilter === "last-month") {
      const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0)
      matchesDate = txDate >= startOfLastMonth && txDate <= endOfLastMonth
    } else if (dateFilter === "this-year") {
      const startOfYear = new Date(today.getFullYear(), 0, 1)
      matchesDate = txDate >= startOfYear
    }

    return matchesSearch && matchesType && matchesCategory && matchesDate
  })

  return (
    <div className="container py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
          <p className="text-muted-foreground">View and manage all your household transactions</p>
        </div>
        <Link href="/transactions/new">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Transaction
          </Button>
        </Link>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Narrow down transactions by search term, type, category, or date</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Input
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="expense">Expenses Only</SelectItem>
                  <SelectItem value="income">Income Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by date" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="this-month">This Month</SelectItem>
                  <SelectItem value="last-month">Last Month</SelectItem>
                  <SelectItem value="this-year">This Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>{filteredTransactions.length} transactions found</CardDescription>
        </CardHeader>
        <CardContent>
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
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6">
                    Loading transactions...
                  </TableCell>
                </TableRow>
              ) : filteredTransactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                    No transactions found. Try adjusting your filters or add a new transaction.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="font-medium">
                      {new Date(transaction.transaction_date).toLocaleDateString()}
                    </TableCell>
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
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
