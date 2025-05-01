"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BarChart3, Home, PlusCircle, Settings, Tag } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { MobileNav } from "@/components/mobile-nav"
import { UserNav } from "@/components/user-nav"

export function SiteHeader() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background">
      <div className="container flex h-16 items-center space-x-4 sm:justify-between sm:space-x-0">
        <div className="flex gap-6 md:gap-10">
          <Link href="/" className="flex items-center space-x-2">
            <span className="inline-block font-bold">Household Finance</span>
          </Link>
          <nav className="hidden md:flex gap-6">
            <Link
              href="/"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/" && "text-foreground",
              )}
            >
              <Home className="mr-1 h-4 w-4" />
              Dashboard
            </Link>
            <Link
              href="/transactions"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/transactions" && "text-foreground",
              )}
            >
              <BarChart3 className="mr-1 h-4 w-4" />
              Transactions
            </Link>
            <Link
              href="/categories"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/categories" && "text-foreground",
              )}
            >
              <Tag className="mr-1 h-4 w-4" />
              Categories
            </Link>
            <Link
              href="/settings"
              className={cn(
                "flex items-center text-sm font-medium text-muted-foreground",
                pathname === "/settings" && "text-foreground",
              )}
            >
              <Settings className="mr-1 h-4 w-4" />
              Settings
            </Link>
          </nav>
        </div>
        <div className="flex flex-1 items-center justify-end space-x-4">
          <div className="hidden md:flex">
            <Link href="/transactions/new">
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Transaction
              </Button>
            </Link>
          </div>
          <UserNav />
          <MobileNav />
        </div>
      </div>
    </header>
  )
}
