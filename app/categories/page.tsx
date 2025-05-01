"use client"

import { useState, useEffect } from "react"
import { Edit, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabase"

interface Category {
  id: string
  name: string
  type: "expense" | "income"
}

export default function CategoriesPage() {
  const { user } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [newCategory, setNewCategory] = useState({ name: "", type: "expense" })
  const [editCategory, setEditCategory] = useState<Category | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null)
  const [filter, setFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [householdId, setHouseholdId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchCategories = async () => {
      if (!user) return

      try {
        setIsLoading(true)
        setError(null)

        // Get user's household
        const { data: householdMember, error: householdError } = await supabase
          .from("household_members")
          .select("household_id")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single()

        if (householdError) {
          console.error("Error fetching household:", householdError)
          setError("Could not fetch household data")
          return
        }

        if (!householdMember) {
          setError("No household found")
          setIsLoading(false)
          return
        }

        setHouseholdId(householdMember.household_id)

        // Fetch categories
        const { data, error: categoriesError } = await supabase
          .from("categories")
          .select("*")
          .eq("household_id", householdMember.household_id)
          .order("name")

        if (categoriesError) {
          console.error("Error fetching categories:", categoriesError)
          setError("Could not fetch categories")
          return
        }

        if (data) {
          setCategories(data)
        }
      } catch (err: any) {
        console.error("Error in fetchCategories:", err)
        setError(err.message || "An error occurred while fetching categories")
      } finally {
        setIsLoading(false)
      }
    }

    fetchCategories()
  }, [user])

  const filteredCategories = categories.filter((category) => filter === "all" || category.type === filter)

  const handleAddCategory = async () => {
    if (!user || !householdId) {
      toast({
        title: "Error",
        description: "You must be logged in to add categories",
        variant: "destructive",
      })
      return
    }

    if (newCategory.name.trim() === "") {
      toast({
        title: "Error",
        description: "Category name cannot be empty",
        variant: "destructive",
      })
      return
    }

    try {
      const { data, error } = await supabase
        .from("categories")
        .insert({
          household_id: householdId,
          name: newCategory.name.trim(),
          type: newCategory.type,
        })
        .select()

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Error",
            description: "A category with this name already exists",
            variant: "destructive",
          })
        } else {
          throw error
        }
        return
      }

      if (data) {
        setCategories([...categories, data[0]])
        setNewCategory({ name: "", type: "expense" })
        setIsAddDialogOpen(false)

        toast({
          title: "Category added",
          description: `${newCategory.name} has been added to your categories.`,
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

  const handleEditCategory = async () => {
    if (!editCategory || !householdId) return

    if (editCategory.name.trim() === "") {
      toast({
        title: "Error",
        description: "Category name cannot be empty",
        variant: "destructive",
      })
      return
    }

    try {
      const { data, error } = await supabase
        .from("categories")
        .update({
          name: editCategory.name.trim(),
          type: editCategory.type,
        })
        .eq("id", editCategory.id)
        .eq("household_id", householdId)
        .select()

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Error",
            description: "A category with this name already exists",
            variant: "destructive",
          })
        } else {
          throw error
        }
        return
      }

      if (data) {
        setCategories(categories.map((category) => (category.id === editCategory.id ? data[0] : category)))
        setIsEditDialogOpen(false)

        toast({
          title: "Category updated",
          description: `${editCategory.name} has been updated.`,
        })
      }
    } catch (error: any) {
      console.error("Error updating category:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update category. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteCategory = async () => {
    if (!categoryToDelete || !householdId) return

    try {
      // Check if category is used in transactions
      const { count, error: countError } = await supabase
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("category_id", categoryToDelete)

      if (countError) {
        throw countError
      }

      if (count && count > 0) {
        // Category is used in transactions, show warning
        const confirmDelete = window.confirm(
          `This category is used in ${count} transactions. Deleting it will remove the category from these transactions. Are you sure you want to continue?`,
        )

        if (!confirmDelete) {
          setIsDeleteDialogOpen(false)
          return
        }

        // Update transactions to remove category
        const { error: updateError } = await supabase
          .from("transactions")
          .update({ category_id: null })
          .eq("category_id", categoryToDelete)

        if (updateError) {
          throw updateError
        }
      }

      // Delete the category
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", categoryToDelete)
        .eq("household_id", householdId)

      if (error) throw error

      setCategories(categories.filter((category) => category.id !== categoryToDelete))
      setIsDeleteDialogOpen(false)

      toast({
        title: "Category deleted",
        description: "The category has been deleted.",
      })
    } catch (error: any) {
      console.error("Error deleting category:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete category. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="container py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
          <p className="text-muted-foreground">Manage your transaction categories</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Category</DialogTitle>
              <DialogDescription>Create a new category for your transactions</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Name
                </Label>
                <Input
                  id="name"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  className="col-span-3"
                  placeholder="e.g. Groceries, Rent, Salary"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="type" className="text-right">
                  Type
                </Label>
                <Select
                  value={newCategory.type}
                  onValueChange={(value) => setNewCategory({ ...newCategory, type: value as "expense" | "income" })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddCategory}>Add Category</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-md p-4 mb-4">Error: {error}</div>}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Categories</CardTitle>
              <CardDescription>Manage and organize your transaction categories</CardDescription>
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="expense">Expenses Only</SelectItem>
                <SelectItem value="income">Income Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6">
                    Loading categories...
                  </TableCell>
                </TableRow>
              ) : filteredCategories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                    No categories found. Add a new category to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell className="capitalize">{category.type}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditCategory(category)
                            setIsEditDialogOpen(true)
                          }}
                        >
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setCategoryToDelete(category.id)
                            setIsDeleteDialogOpen(true)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Category Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
            <DialogDescription>Make changes to your category</DialogDescription>
          </DialogHeader>
          {editCategory && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-name" className="text-right">
                  Name
                </Label>
                <Input
                  id="edit-name"
                  value={editCategory.name}
                  onChange={(e) => setEditCategory({ ...editCategory, name: e.target.value })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-type" className="text-right">
                  Type
                </Label>
                <Select
                  value={editCategory.type}
                  onValueChange={(value) => setEditCategory({ ...editCategory, type: value as "expense" | "income" })}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditCategory}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this category? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteCategory}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Toaster />
    </div>
  )
}
