"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/components/auth-provider"

export default function DebugPage() {
  const { user, profile, session } = useAuth()
  const [connectionStatus, setConnectionStatus] = useState<string>("Checking...")
  const [tables, setTables] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
  const [envVars, setEnvVars] = useState<{ [key: string]: string | undefined }>({})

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
      } catch (e: any) {
        setConnectionStatus(`Exception: ${e.message}`)
        setError(e.message)
      }
    }

    checkConnection()
  }, [])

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
            <Button onClick={() => window.location.reload()}>Refresh</Button>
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
