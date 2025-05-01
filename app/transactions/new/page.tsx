"use client"

import type React from "react"

import { useState } from "react"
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

export default function NewTransactionPage() {
  const router = useRouter()
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [transactionType, setTransactionType] = useState("expense")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    toast({
      title: "Transaction added",
      description: "Your transaction has been successfully recorded.",
    })

    // In a real app, we would save the transaction to the database here
    setTimeout(() => {
      router.push("/")
    }, 1500)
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
              <RadioGroup defaultValue="expense" className="flex space-x-4" onValueChange={setTransactionType}>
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
                <Input id="amount" type="number" step="0.01" min="0.01" placeholder="0.00" className="pl-8" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" placeholder="What was this for?" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" defaultValue={new Date().toISOString().split("T")[0]} required />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="category">Category</Label>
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
                    <Button
                      type="button"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        toast({
                          title: "Category added",
                          description: "Your new category has been created.",
                        })
                        setShowNewCategory(false)
                      }}
                    >
                      Add Category
                    </Button>
                  </div>
                </div>
              ) : (
                <Select defaultValue={transactionType === "income" ? "income" : "groceries"}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {transactionType === "expense" ? (
                      <>
                        <SelectItem value="groceries">Groceries</SelectItem>
                        <SelectItem value="utilities">Utilities</SelectItem>
                        <SelectItem value="rent">Rent/Mortgage</SelectItem>
                        <SelectItem value="entertainment">Entertainment</SelectItem>
                        <SelectItem value="dining">Dining Out</SelectItem>
                        <SelectItem value="transportation">Transportation</SelectItem>
                        <SelectItem value="healthcare">Healthcare</SelectItem>
                        <SelectItem value="education">Education</SelectItem>
                        <SelectItem value="shopping">Shopping</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="income">Salary/Wages</SelectItem>
                        <SelectItem value="bonus">Bonus</SelectItem>
                        <SelectItem value="gift">Gift</SelectItem>
                        <SelectItem value="interest">Interest/Dividends</SelectItem>
                        <SelectItem value="refund">Refund</SelectItem>
                        <SelectItem value="other-income">Other Income</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea id="notes" placeholder="Any additional details..." />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full">
              Save Transaction
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Toaster />
    </div>
  )
}
