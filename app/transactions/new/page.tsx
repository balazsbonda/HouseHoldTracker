"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { toast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

export default function NewTransactionPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [transactionType, setTransactionType] = useState("expense")
  const [isLoading, setIsLoading] = useState(false)
  const [categories, setCategories] = useState<any[]>([])
  const [householdId, setHouseholdId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    amount: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
    categoryId: "",
    notes: "",
  })

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return

      try {
        console.log("Fetching household for user:", user.id)

        // Use the RPC function to get the household ID
        const { data: householdData, error: householdError } = await supabase.rpc("get_user_household_id", {
          user_id_param: user.id,
        })

        if (householdError) {
          console.error("Error fetching household:", householdError)
          toast({
            title: "Error",
            description: "Could not fetch household data. Please try again.",
            variant: "destructive",
          })
          return
        }

        if (householdData) {
          console.log("Found household:", householdData)
          setHouseholdId(householdData)

          // Fetch categories
          const { data: categoriesData, error: categoriesError } = await supabase
            .from("categories")
            .select("*")
            .eq("household_id", householdData)
            .eq("type", transactionType)
            .order("name")

          if (categoriesError) {
            console.error("Error fetching categories:", categoriesError)
            toast({
              title: "Error",
              description: "Failed to load categories. Please try again.",
              variant: "destructive",
            })
            return
          }

          if (categoriesData) {
            console.log("Found categories:", categoriesData.length)
            setCategories(categoriesData)
            // Set default category if available
            if (categoriesData.length > 0) {
              setFormData((prev) => ({ ...prev, categoryId: categoriesData[0].id }))
            }
          }
        } else {
          console.error("No household found for user")
          toast({
            title: "Error",
            description: "No household found for your account.",
            variant: "destructive",
          })
        }
      } catch (error) {
        console.error("Error fetching data:", error)
        toast({
          title: "Error",
          description: "Failed to load data. Please try again.",
          variant: "destructive",
        })
      }
    }

    if (user) {
      fetchData()
    }
  }, [user, transactionType])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSelectChange = (id: string, value: string) => {
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user || !householdId) {
      toast({
        title: "Error",
        description: "You must be logged in to add transactions.",
        variant: "destructive",
      })
      return
    }

    if (!formData.amount || Number.parseFloat(formData.amount) <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount.",
        variant: "destructive",
      })
      return
    }

    if (!formData.description.trim()) {
      toast({
        title: "Error",
        description: "Please enter a description.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      // Calculate amount based on transaction type
      const amount =
        transactionType === "expense" ? -Math.abs(Number(formData.amount)) : Math.abs(Number(formData.amount))

      const transactionData = {
        household_id: householdId,
        category_id: formData.categoryId || null,
        created_by: user.id,
        description: formData.description.trim(),
        amount: amount,
        transaction_date: formData.date,
        notes: formData.notes.trim() || null,
      }

      console.log("Adding transaction with data:", transactionData)

      // Insert transaction
      const { data, error } = await supabase.from("transactions").insert(transactionData).select()

      if (error) {
        console.error("Error adding transaction:", error)
        throw error
      }

      console.log("Transaction added:", data)

      // Show success message and wait for it to be seen
      toast({
        title: "Transaction added",
        description: "Your transaction has been successfully recorded.",
      })

      // Navigate back after a short delay to ensure the toast is seen
      setTimeout(() => {
        router.push("/transactions")
      }, 2000)
    } catch (error: any) {
      console.error("Error adding transaction:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to add transaction. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddCategory = async () => {
    if (!user || !householdId) return

    const newCategoryName = (document.getElementById("new-category") as HTMLInputElement)?.value

    if (!newCategoryName || newCategoryName.trim() === "") {
      toast({
        title: "Error",
        description: "Category name cannot be empty",
        variant: "destructive",
      })
      return
    }

    try {
      const categoryData = {
        household_id: householdId,
        name: newCategoryName.trim(),
        type: transactionType,
      }

      console.log("Adding new category:", categoryData)

      const { data, error } = await supabase.from("categories").insert(categoryData).select()

      if (error) {
        console.error("Error adding category:", error)
        throw error
      }

      if (data) {
        console.log("Category added:", data)
        // Add new category to list and select it
        setCategories((prev) => [...prev, data[0]])
        setFormData((prev) => ({ ...prev, categoryId: data[0].id }))
        setShowNewCategory(false)

        toast({
          title: "Category added",
          description: "Your new category has been created.",
        })
      }
    } catch (error: any) {
      console.error("Error adding category:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to add category. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="container max-w-md py-6">
      <div className="flex items-center mb-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Add New Transaction</CardTitle>
          <CardDescription>Record a new spending or earning for your household</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Transaction Type</Label>
              <RadioGroup
                defaultValue="expense"
                className="flex space-x-4"
                value={transactionType}
                onValueChange={setTransactionType}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="expense" id="expense" />
                  <Label htmlFor="expense">Expense</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="income" id="income" />
                  <Label htmlFor="income">Income</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2">$</span>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  className="pl-8"
                  required
                  value={formData.amount}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="What was this for?"
                required
                value={formData.description}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" required value={formData.date} onChange={handleChange} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="categoryId">Category</Label>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowNewCategory(!showNewCategory)}>
                  <Plus className="h-4 w-4 mr-1" />
                  New Category
                </Button>
              </div>

              {showNewCategory ? (
                <div className="space-y-2">
                  <Input id="new-category" placeholder="Enter new category name" />
                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setShowNewCategory(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="button" size="sm" className="w-full" onClick={handleAddCategory}>
                      Add Category
                    </Button>
                  </div>
                </div>
              ) : (
                <Select value={formData.categoryId} onValueChange={(value) => handleSelectChange("categoryId", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.length === 0 ? (
                      <SelectItem value="none" disabled>
                        No categories available
                      </SelectItem>
                    ) : (
                      categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any additional details..."
                value={formData.notes}
                onChange={handleChange}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Transaction"}
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Toaster />
    </div>
  )
}
