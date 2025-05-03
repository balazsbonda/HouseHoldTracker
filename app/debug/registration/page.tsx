"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/components/auth-provider"

export default function RegistrationDebugPage() {
  const { user } = useAuth()
  const [userId, setUserId] = useState(user?.id || "")
  const [results, setResults] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)

  const checkRegistration = async () => {
    if (!userId) {
      setResults({ error: "Please enter a user ID" })
      return
    }

    setIsLoading(true)
    try {
      // Call our API to check registration status
      const response = await fetch("/api/auth/check-registration", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to check registration status")
      }

      const data = await response.json()
      setResults(data)
    } catch (error: any) {
      setResults({ error: error.message || "An error occurred" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container py-10">
      <h1 className="text-3xl font-bold mb-6">Registration Debug Tool</h1>
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Check Registration Status</CardTitle>
          <CardDescription>
            Enter a user ID to check if all required components were created during registration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <div className="flex space-x-2">
                <Input
                  id="userId"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter user ID"
                />
                <Button onClick={checkRegistration} disabled={isLoading}>
                  {isLoading ? "Checking..." : "Check"}
                </Button>
              </div>
              {user && (
                <p className="text-xs text-muted-foreground">
                  Current logged in user ID: {user.id} (click to use)
                  <Button variant="link" className="p-0 h-auto text-xs" onClick={() => setUserId(user.id)}>
                    Use this ID
                  </Button>
                </p>
              )}
            </div>

            {results && (
              <div className="space-y-4 mt-6">
                {results.error ? (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-md p-4">
                    Error: {results.error}
                  </div>
                ) : (
                  <>
                    <div className="bg-gray-50 p-4 rounded-md">
                      <h3 className="font-medium mb-2">Registration Status Summary:</h3>
                      <div
                        className={`text-lg font-bold ${
                          results.summary.isComplete ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {results.summary.isComplete ? "✅ Registration Complete" : "❌ Registration Incomplete"}
                      </div>
                      {!results.summary.isComplete && (
                        <div className="mt-2">
                          <p>Missing components:</p>
                          <ul className="list-disc list-inside">
                            {results.summary.missingComponents.map((component: string) => (
                              <li key={component} className="text-red-600">
                                {component}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="bg-gray-50 p-4 rounded-md">
                        <h3 className="font-medium mb-2">Profile:</h3>
                        <div className={`text-sm ${results.profile.exists ? "text-green-600" : "text-red-600"}`}>
                          {results.profile.exists ? "✅ Exists" : "❌ Missing"}
                        </div>
                        {results.profile.data && (
                          <pre className="mt-2 text-xs bg-white p-2 rounded border overflow-auto max-h-40">
                            {JSON.stringify(results.profile.data, null, 2)}
                          </pre>
                        )}
                      </div>

                      <div className="bg-gray-50 p-4 rounded-md">
                        <h3 className="font-medium mb-2">Household Membership:</h3>
                        <div
                          className={`text-sm ${
                            results.householdMembership.exists ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {results.householdMembership.exists ? "✅ Exists" : "❌ Missing"}
                        </div>
                        {results.householdMembership.data && (
                          <pre className="mt-2 text-xs bg-white p-2 rounded border overflow-auto max-h-40">
                            {JSON.stringify(results.householdMembership.data, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-md">
                      <h3 className="font-medium mb-2">Categories:</h3>
                      <div className={`text-sm ${results.categories.exists ? "text-green-600" : "text-red-600"}`}>
                        {results.categories.exists
                          ? `✅ Exists (${results.categories.count} categories)`
                          : "❌ Missing"}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
