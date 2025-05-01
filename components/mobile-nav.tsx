"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BarChart3, Home, Menu, PlusCircle, Settings, Tag, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

export function MobileNav() {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
        >
          <Menu className="h-6 w-6" />
          <span className="sr-only">Toggle Menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="pr-0">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2" onClick={() => setOpen(false)}>
            <span className="font-bold">Household Finance</span>
          </Link>
          <Button
            variant="ghost"
            className="px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
            onClick={() => setOpen(false)}
          >
            <X className="h-6 w-6" />
            <span className="sr-only">Close</span>
          </Button>
        </div>
        <ScrollArea className="my-4 h-[calc(100vh-8rem)] pb-10 pl-6">
          <div className="flex flex-col space-y-4">
            <Link
              href="/"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/" && "text-foreground",
              )}
              onClick={() => setOpen(false)}
            >
              <Home className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
            <Link
              href="/transactions"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/transactions" && "text-foreground",
              )}
              onClick={() => setOpen(false)}
            >
              <BarChart3 className="mr-2 h-4 w-4" />
              Transactions
            </Link>
            <Link
              href="/categories"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/categories" && "text-foreground",
              )}
              onClick={() => setOpen(false)}
            >
              <Tag className="mr-2 h-4 w-4" />
              Categories
            </Link>
            <Link
              href="/settings"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/settings" && "text-foreground",
              )}
              onClick={() => setOpen(false)}
            >
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Link>
            <div className="mt-4">
              <Link href="/transactions/new" onClick={() => setOpen(false)}>
                <Button className="w-full">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Transaction
                </Button>
              </Link>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
