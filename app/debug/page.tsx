"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/components/auth-provider"

export default function DebugPage() {
  const { user, profile, session } = useAuth()
  const [connectionStatus, setConnectionStatus] = useState<string>("Checking...")
  const [tables, setTables] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
  const [envVars, setEnvVars] = useState<{ [key: string]: string | undefined }>({})
  const [profiles, setProfiles] = useState<any[]>([])
  const [households, setHouseholds] = useState<any[]>([])
  const [householdMembers, setHouseholdMembers] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])

  useEffect(() => {
    // Check environment variables
    setEnvVars({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ? `${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.substring(0, 5)}...`
        : undefined,
    })

    const checkConnection = async () => {
      try {
        // Test connection
        const { data, error } = await supabase.from("profiles").select("count").limit(1)

        if (error) {
          setConnectionStatus(`Error: ${error.message}`)
          setError(error.message)
          return
        }

        setConnectionStatus("Connected successfully")

        // Get tables
        const { data: tablesData } = await supabase
          .from("pg_catalog.pg_tables")
          .select("tablename")
          .eq("schemaname", "public")

        if (tablesData) {
          setTables(tablesData)
        }

        // Fetch data from all tables for debugging
        fetchAllData()
      } catch (e: any) {
        setConnectionStatus(`Exception: ${e.message}`)
        setError(e.message)
      }
    }

    checkConnection()
  }, [])

  const fetchAllData = async () => {
    try {
      // Fetch profiles
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10)

      if (profilesData) {
        setProfiles(profilesData)
      }

      // Fetch households
      const { data: householdsData } = await supabase
        .from("households")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10)

      if (householdsData) {
        setHouseholds(householdsData)
      }

      // Fetch household members
      const { data: membersData } = await supabase
        .from("household_members")
        .select("*, profiles:user_id(name)")
        .order("created_at", { ascending: false })
        .limit(10)

      if (membersData) {
        setHouseholdMembers(membersData)
      }

      // Fetch transactions
      const { data: transactionsData } = await supabase
        .from("transactions")
        .select("*, profiles:created_by(name), category:category_id(name)")
        .order("created_at", { ascending: false })
        .limit(10)

      if (transactionsData) {
        setTransactions(transactionsData)
      }

      // Fetch categories
      const { data: categoriesData } = await supabase.from("categories").select("*").order("name").limit(20)

      if (categoriesData) {
        setCategories(categoriesData)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    }
  }

  return (
    <div className="container py-10">
      <h1 className="text-3xl font-bold mb-6">Supabase Debug Page</h1>

      <div className="grid gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Environment Variables</CardTitle>
            <CardDescription>Check if your environment variables are set correctly</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">NEXT_PUBLIC_SUPABASE_URL:</span>
                <span className={envVars.NEXT_PUBLIC_SUPABASE_URL ? "text-green-500" : "text-red-500"}>
                  {envVars.NEXT_PUBLIC_SUPABASE_URL || "Not set"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">NEXT_PUBLIC_SUPABASE_ANON_KEY:</span>
                <span className={envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "text-green-500" : "text-red-500"}>
                  {envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY || "Not set"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Connection Status</CardTitle>
            <CardDescription>Check if your app can connect to Supabase</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className={`text-lg ${connectionStatus.includes("Error") || connectionStatus.includes("Exception") ? "text-red-500" : "text-green-500"}`}
            >
              {connectionStatus}
            </div>
            {error && (
              <div className="mt-2 p-4 bg-red-50 text-red-800 rounded-md">
                <pre className="whitespace-pre-wrap">{error}</pre>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              onClick={() => {
                window.location.reload()
              }}
            >
              Refresh Page
            </Button>
            <Button onClick={fetchAllData} className="ml-2">
              Refresh Data
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Authentication</CardTitle>
            <CardDescription>Current authentication state</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="font-medium">User:</h3>
                <pre className="mt-1 p-2 bg-gray-100 rounded-md overflow-auto max-h-40">
                  {user ? JSON.stringify(user, null, 2) : "Not logged in"}
                </pre>
              </div>

              <div>
                <h3 className="font-medium">Profile:</h3>
                <pre className="mt-1 p-2 bg-gray-100 rounded-md overflow-auto max-h-40">
                  {profile ? JSON.stringify(profile, null, 2) : "No profile data"}
                </pre>
              </div>

              <div>
                <h3 className="font-medium">Session:</h3>
                <pre className="mt-1 p-2 bg-gray-100 rounded-md overflow-auto max-h-40">
                  {session ? JSON.stringify(session, null, 2) : "No active session"}
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profiles</CardTitle>
            <CardDescription>User profiles in your database</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Created At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.length > 0 ? (
                  profiles.map((profile) => (
                    <TableRow key={profile.id}>
                      <TableCell className="font-mono text-xs">{profile.id}</TableCell>
                      <TableCell>{profile.name}</TableCell>
                      <TableCell>{new Date(profile.created_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center">
                      No profiles found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Households</CardTitle>
            <CardDescription>Households in your database</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Created At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {households.length > 0 ? (
                  households.map((household) => (
                    <TableRow key={household.id}>
                      <TableCell className="font-mono text-xs">{household.id}</TableCell>
                      <TableCell>{household.name}</TableCell>
                      <TableCell className="font-mono text-xs">{household.created_by}</TableCell>
                      <TableCell>{new Date(household.created_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">
                      No households found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Household Members</CardTitle>
            <CardDescription>Household members in your database</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Household ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {householdMembers.length > 0 ? (
                  householdMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-mono text-xs">{member.household_id}</TableCell>
                      <TableCell>{member.profiles?.name || member.user_id}</TableCell>
                      <TableCell>{member.role}</TableCell>
                      <TableCell>{member.status}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">
                      No household members found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transactions</CardTitle>
            <CardDescription>Recent transactions in your database</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length > 0 ? (
                  transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>{transaction.description}</TableCell>
                      <TableCell className={transaction.amount > 0 ? "text-green-600" : "text-red-600"}>
                        ${Math.abs(transaction.amount).toFixed(2)}
                      </TableCell>
                      <TableCell>{transaction.category?.name || "Uncategorized"}</TableCell>
                      <TableCell>{transaction.profiles?.name || "Unknown"}</TableCell>
                      <TableCell>{new Date(transaction.transaction_date).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center">
                      No transactions found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>Categories in your database</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Household ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.length > 0 ? (
                  categories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>{category.name}</TableCell>
                      <TableCell className="capitalize">{category.type}</TableCell>
                      <TableCell className="font-mono text-xs">{category.household_id}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center">
                      No categories found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Database Tables</CardTitle>
            <CardDescription>Tables in your Supabase database</CardDescription>
          </CardHeader>
          <CardContent>
            {tables.length > 0 ? (
              <ul className="space-y-2">
                {tables.map((table, index) => (
                  <li key={index} className="p-2 bg-gray-100 rounded-md">
                    {table.tablename}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No tables found or unable to retrieve table information.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
