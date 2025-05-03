"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { supabase } from "@/lib/supabase"

interface DebugProps {
  householdId: string | null
}

export function HouseholdDebug({ householdId }: DebugProps) {
  const [debugInfo, setDebugInfo] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)

  const runDiagnostics = async () => {
    if (!householdId) {
      setDebugInfo({ error: "No household ID provided" })
      return
    }

    setIsLoading(true)
    try {
      // Direct query to household_members table
      const { data: directMembers, error: directError } = await supabase
        .from("household_members")
        .select("*")
        .eq("household_id", householdId)

      // Query with RLS policies in effect (as used in the app)
      const { data: appMembers, error: appError } = await supabase
        .from("household_members")
        .select(`
          id,
          user_id,
          role,
          status
        `)
        .eq("household_id", householdId)

      // Get user profiles for all members
      const allUserIds = directMembers ? directMembers.map((m) => m.user_id) : []

      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, name, email")
        .in("id", allUserIds.length > 0 ? allUserIds : ["00000000-0000-0000-0000-000000000000"])

      setDebugInfo({
        directQuery: {
          members: directMembers,
          error: directError,
          count: directMembers ? directMembers.length : 0,
        },
        appQuery: {
          members: appMembers,
          error: appError,
          count: appMembers ? appMembers.length : 0,
        },
        profiles: {
          data: profilesData,
          error: profilesError,
          count: profilesData ? profilesData.length : 0,
        },
        differences: {
          missingInApp:
            directMembers && appMembers ? directMembers.filter((dm) => !appMembers.some((am) => am.id === dm.id)) : [],
        },
      })
    } catch (error) {
      setDebugInfo({ error })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Household Members Diagnostics</CardTitle>
      </CardHeader>
      <CardContent>
        <Button onClick={runDiagnostics} disabled={isLoading}>
          {isLoading ? "Running Diagnostics..." : "Run Diagnostics"}
        </Button>

        {debugInfo && (
          <div className="mt-4 space-y-4">
            <div>
              <h3 className="font-medium mb-2">Direct Query Results:</h3>
              <div className="bg-gray-100 p-3 rounded-md overflow-auto max-h-40">
                <pre className="text-xs">{JSON.stringify(debugInfo.directQuery, null, 2)}</pre>
              </div>
            </div>

            <div>
              <h3 className="font-medium mb-2">App Query Results:</h3>
              <div className="bg-gray-100 p-3 rounded-md overflow-auto max-h-40">
                <pre className="text-xs">{JSON.stringify(debugInfo.appQuery, null, 2)}</pre>
              </div>
            </div>

            <div>
              <h3 className="font-medium mb-2">Profiles Data:</h3>
              <div className="bg-gray-100 p-3 rounded-md overflow-auto max-h-40">
                <pre className="text-xs">{JSON.stringify(debugInfo.profiles, null, 2)}</pre>
              </div>
            </div>

            <div>
              <h3 className="font-medium mb-2">Missing Members in App Query:</h3>
              <div className="bg-gray-100 p-3 rounded-md overflow-auto max-h-40">
                <pre className="text-xs">{JSON.stringify(debugInfo.differences.missingInApp, null, 2)}</pre>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
