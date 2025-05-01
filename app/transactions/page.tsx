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

// Add these imports at the top
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

// Sample transaction data
const allTransactions = [
  {
    id: "1",
    date: "2023-05-01",
    description: "Grocery Shopping",
    amount: -120.5,
    category: "Groceries",
    user: "John Doe",
  },
  {
    id: "2",
    date: "2023-05-02",
    description: "Salary Deposit",
    amount: 2500.0,
    category: "Income",
    user: "Jane Smith",
  },
  {
    id: "3",
    date: "2023-05-03",
    description: "Electricity Bill",
    amount: -85.2,
    category: "Utilities",
    user: "John Doe",
  },
  {
    id: "4",
    date: "2023-05-05",
    description: "Freelance Payment",
    amount: 350.0,
    category: "Income",
    user: "John Doe",
  },
  {
    id: "5",
    date: "2023-05-07",
    description: "Restaurant Dinner",
    amount: -65.3,
    category: "Dining",
    user: "Jane Smith",
  },
  {
    id: "6",
    date: "2023-05-10",
    description: "Gas Station",
    amount: -45.0,
    category: "Transportation",
    user: "John Doe",
  },
  {
    id: "7",
    date: "2023-05-12",
    description: "Movie Tickets",
    amount: -30.0,
    category: "Entertainment",
    user: "Jane Smith",
  },
  {
    id: "8",
    date: "2023-05-15",
    description: "Internet Bill",
    amount: -60.0,
    category: "Utilities",
    user: "John Doe",
  },
  {
    id: "9",
    date: "2023-05-20",
    description: "Bonus Payment",
    amount: 500.0,
    category: "Income",
    user: "Jane Smith",
  },
  {
    id: "10",
    date: "2023-05-25",
    description: "Clothing Purchase",
    amount: -120.0,
    category: "Shopping",
    user: "John Doe",
  },
]

export default function TransactionsPage() {
  // Add these state variables inside the component
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [transactions, setTransactions] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [categoryFilter, setcategoryFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState("all")

  // Add this useEffect to fetch transactions
  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user) return

      try {
        setIsLoading(true)

        // Get user's household
        const { data: householdMember } = await supabase
          .from("household_members")
          .select("household_id")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single()

        if (!householdMember) {
          setIsLoading(false)
          return
        }

        // Fetch transactions
        const { data } = await supabase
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

        if (data) {
          console.log("Fetched transactions:", data)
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

  // Replace the filteredTransactions variable with this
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

    return matchesSearch && matchesType && matchesCategory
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
              <Select value={categoryFilter} onValueChange={setcategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Groceries">Groceries</SelectItem>
                  <SelectItem value="Utilities">Utilities</SelectItem>
                  <SelectItem value="Income">Income</SelectItem>
                  <SelectItem value="Dining">Dining</SelectItem>
                  <SelectItem value="Transportation">Transportation</SelectItem>
                  <SelectItem value="Entertainment">Entertainment</SelectItem>
                  <SelectItem value="Shopping">Shopping</SelectItem>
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
                  <SelectItem value="custom">Custom Range</SelectItem>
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
