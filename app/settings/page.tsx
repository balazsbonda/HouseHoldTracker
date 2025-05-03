"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Home, LogOut, UserIcon, Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"
import { HouseholdDebug } from "@/components/household-debug"

interface HouseholdMember {
  id: string
  user_id: string
  role: string
  status: string
  profile_name?: string
  profile_email?: string
}

export default function SettingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { user, profile, signOut, refreshProfile } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [isInviting, setIsInviting] = useState(false)
  const [householdId, setHouseholdId] = useState<string | null>(null)
  const [householdMembers, setHouseholdMembers] = useState<HouseholdMember[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showDebug, setShowDebug] = useState(false)

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
  })

  useEffect(() => {
    if (profile) {
      setProfileForm({
        name: profile.name,
        email: user?.email || "",
      })
    }
  }, [profile, user])

  useEffect(() => {
    const fetchHouseholdData = async () => {
      if (!user) return

      try {
        setIsLoading(true)
        setError(null)

        // Get user's household
        const { data: householdId, error: householdError } = await supabase.rpc("get_user_household_id", {
          user_id_param: user.id,
        })

        if (householdError) {
          console.error("Error fetching household:", householdError)
          setError("Could not fetch household data")
          return
        }

        if (!householdId) {
          setError("No household found")
          setIsLoading(false)
          return
        }

        setHouseholdId(householdId)
        console.log("Found household ID:", householdId)

        // DIRECT QUERY: Bypass RLS policies to get all household members
        // This is a more direct approach that should return all members
        const { data: directMembersData, error: directMembersError } = await supabase
          .from("household_members")
          .select("*")
          .eq("household_id", householdId)

        if (directMembersError) {
          console.error("Error with direct query for household members:", directMembersError)
          setError("Could not fetch household members with direct query")
          return
        }

        console.log("Direct query found members:", directMembersData?.length || 0)

        if (!directMembersData || directMembersData.length === 0) {
          setHouseholdMembers([])
          setIsLoading(false)
          return
        }

        // Get user profiles for the members
        const userIds = directMembersData.map((member) => member.user_id)
        console.log("User IDs to fetch profiles for:", userIds)

        const { data: profilesData, error: profilesError } = await supabase
          .from("profiles")
          .select("id, name, email")
          .in("id", userIds)

        if (profilesError) {
          console.error("Error fetching profiles:", profilesError)
          setError("Could not fetch member profiles")
          return
        }

        console.log("Found profiles:", profilesData ? profilesData.length : 0)

        // Create a map of user profiles
        const profileMap = new Map()
        if (profilesData) {
          profilesData.forEach((profile) => {
            profileMap.set(profile.id, {
              name: profile.name,
              email: profile.email,
            })
          })
        }

        // Combine the data
        const enrichedMembers = directMembersData.map((member) => {
          const memberProfile = profileMap.get(member.user_id)
          return {
            ...member,
            profile_name: memberProfile?.name || "Unknown",
            profile_email: memberProfile?.email || null,
          }
        })

        console.log("Enriched members:", enrichedMembers.length)
        setHouseholdMembers(enrichedMembers)
      } catch (err: any) {
        console.error("Error in fetchHouseholdData:", err)
        setError(err.message || "An error occurred while fetching household data")
      } finally {
        setIsLoading(false)
      }
    }

    fetchHouseholdData()
  }, [user])

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setProfileForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) return

    setIsSaving(true)

    try {
      // Update profile in database
      const { error } = await supabase
        .from("profiles")
        .update({
          name: profileForm.name,
        })
        .eq("id", user.id)

      if (error) throw error

      // Refresh profile data in context
      await refreshProfile()

      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully.",
      })
    } catch (error: any) {
      console.error("Error updating profile:", error)
      toast({
        title: "Update failed",
        description: error.message || "There was a problem updating your profile. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user || !householdId) {
      toast({
        title: "Error",
        description: "You must be logged in and have a household to invite members",
        variant: "destructive",
      })
      return
    }

    if (!inviteEmail || !inviteEmail.includes("@")) {
      toast({
        title: "Invalid email",
        description: "Please enter a valid email address",
        variant: "destructive",
      })
      return
    }

    setIsInviting(true)

    try {
      // Check if user exists
      const { data: existingUser, error: userError } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", inviteEmail)
        .maybeSingle()

      if (userError) throw userError

      if (!existingUser) {
        // In a real app, you would send an email invitation here
        toast({
          title: "User not found",
          description: "This user is not registered. In a production app, we would send them an invitation email.",
        })
        setInviteEmail("")
        return
      }

      // Check if user is already a member
      const { data: existingMember, error: memberError } = await supabase
        .from("household_members")
        .select("id")
        .eq("household_id", householdId)
        .eq("user_id", existingUser.id)
        .maybeSingle()

      if (memberError) throw memberError

      if (existingMember) {
        toast({
          title: "Already a member",
          description: "This user is already a member of your household.",
          variant: "destructive",
        })
        return
      }

      // Add user to household
      const { error: inviteError } = await supabase.from("household_members").insert({
        household_id: householdId,
        user_id: existingUser.id,
        role: "member",
        status: "active", // In a real app, this would be 'invited' until they accept
      })

      if (inviteError) throw inviteError

      toast({
        title: "Member added",
        description: `${inviteEmail} has been added to your household.`,
      })

      // Refresh the household members list using the same direct query approach
      const { data: updatedMembers, error: refreshError } = await supabase
        .from("household_members")
        .select("*")
        .eq("household_id", householdId)

      if (refreshError) throw refreshError

      if (updatedMembers) {
        // Get user profiles for the members
        const userIds = updatedMembers.map((member) => member.user_id)

        const { data: profilesData } = await supabase.from("profiles").select("id, name, email").in("id", userIds)

        // Create a map of user profiles
        const profileMap = new Map()
        if (profilesData) {
          profilesData.forEach((profile) => {
            profileMap.set(profile.id, {
              name: profile.name,
              email: profile.email,
            })
          })
        }

        // Combine the data
        const enrichedMembers = updatedMembers.map((member) => {
          const memberProfile = profileMap.get(member.user_id)
          return {
            ...member,
            profile_name: memberProfile?.name || "Unknown",
            profile_email: memberProfile?.email || null,
          }
        })

        setHouseholdMembers(enrichedMembers)
      }

      setInviteEmail("")
    } catch (error: any) {
      console.error("Error inviting member:", error)
      toast({
        title: "Invitation failed",
        description: error.message || "There was a problem sending the invitation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsInviting(false)
    }
  }

  if (!user || !profile) {
    return <div className="container py-10 text-center">Loading...</div>
  }

  return (
    <div className="container py-10">
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground">Manage your account and household settings</p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => setShowDebug(!showDebug)}>
              {showDebug ? "Hide Debug" : "Show Debug"}
            </Button>
            <Button variant="outline" onClick={() => router.push("/")}>
              <Home className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-md p-4">Error: {error}</div>}

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="profile">
              <UserIcon className="mr-2 h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="household">
              <Users className="mr-2 h-4 w-4" />
              Household
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={profile.avatar_url || "/placeholder.svg"} alt={profile.name} />
                    <AvatarFallback className="text-lg">{profile.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle>Profile Information</CardTitle>
                    <CardDescription>Update your personal details and preferences</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <form onSubmit={handleProfileSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" name="name" value={profileForm.name} onChange={handleProfileChange} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={profileForm.email}
                      disabled
                      className="bg-gray-50"
                    />
                    <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button variant="outline" type="button" onClick={() => signOut()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save changes"}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="household" className="mt-6 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Household Members</CardTitle>
                <CardDescription>Manage who has access to your household finances</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">Loading household members...</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {householdMembers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                            No household members found
                          </TableCell>
                        </TableRow>
                      ) : (
                        householdMembers.map((member) => (
                          <TableRow key={member.id}>
                            <TableCell className="font-medium">{member.profile_name || "Unknown"}</TableCell>
                            <TableCell>{member.profile_email || "No email"}</TableCell>
                            <TableCell className="capitalize">{member.role}</TableCell>
                            <TableCell>
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                  member.status === "active"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-yellow-100 text-yellow-800"
                                }`}
                              >
                                {member.status}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Invite New Member</CardTitle>
                <CardDescription>Add a new person to your household finances</CardDescription>
              </CardHeader>
              <form onSubmit={handleInviteMember}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="inviteEmail">Email Address</Label>
                    <div className="flex space-x-2">
                      <Input
                        id="inviteEmail"
                        type="email"
                        placeholder="name@example.com"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        required
                      />
                      <Button type="submit" disabled={isInviting}>
                        {isInviting ? "Sending..." : "Send Invite"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </form>
            </Card>

            {showDebug && householdId && <HouseholdDebug householdId={householdId} />}
          </TabsContent>
        </Tabs>
      </div>
      <Toaster />
    </div>
  )
}
