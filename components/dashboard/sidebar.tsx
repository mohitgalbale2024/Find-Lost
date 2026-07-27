"use client"

import { useState } from "react"
import {
  MapPin,
  Search,
  Home,
  BarChart3,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  MessageSquare,
  Bell,
  User
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { useSession } from "@/components/providers/SessionProvider"

const sidebarItems = [
  { icon: Home, label: "Dashboard", href: "/dashboard" },
  { icon: Bell, label: "Notifications", href: "/dashboard/notifications" },
  { icon: MessageSquare, label: "Chat", href: "/dashboard/chat" },
  { icon: FileText, label: "Reports", href: "/dashboard/reports" },
  { icon: Search, label: "Search", href: "/dashboard/search" },
  { icon: BarChart3, label: "Statistics", href: "/dashboard/statistics" },
  { icon: Settings, label: "Settings", href: "/dashboard/settings" },
]

interface SidebarProps {
  className?: string
}

export function DashboardSidebar({ className }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const { signOut, user } = useSession()

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const initials = getInitials(user?.user_metadata?.full_name || user?.email)

  return (
    <div className={cn(
      "flex flex-col border-r border-border bg-sidebar transition-all duration-300",
      collapsed ? "w-16" : "w-64",
      className
    )}>
      <div className="flex h-16 items-center gap-2 px-4 border-b border-border">
        <MapPin className="h-7 w-7 text-primary" />
        {!collapsed && <span className="text-lg font-bold tracking-tight text-foreground">Finding AI</span>}
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <Menu className="h-[18px] w-[18px]" /> : <X className="h-[18px] w-[18px]" />}
        </Button>
      </div>
      <nav className="flex-1 py-4 space-y-1 px-2">
        {sidebarItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname?.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "sidebar-item",
                isActive && "sidebar-item-active"
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>
      <div className="p-2 border-t border-border space-y-1">
        <Link
          href="/dashboard/settings"
          className={cn(
            "sidebar-item w-full",
            pathname === "/dashboard/settings" && "sidebar-item-active"
          )}
        >
          {collapsed ? (
            <Avatar className="h-[18px] w-[18px]">
              <AvatarImage src={user?.user_metadata?.avatar_url} alt="Profile" />
              <AvatarFallback className="text-[9px]">{initials}</AvatarFallback>
            </Avatar>
          ) : (
            <div className="flex items-center gap-3 w-full">
              <Avatar className="h-6 w-6">
                <AvatarImage src={user?.user_metadata?.avatar_url} alt="Profile" />
                <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {user?.user_metadata?.full_name || user?.email?.split("@")[0]}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </p>
              </div>
              <User className="h-4 w-4 opacity-70" />
            </div>
          )}
        </Link>
        <Button
          variant="ghost"
          className="sidebar-item justify-start w-full text-muted-foreground"
          onClick={signOut}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span>Log Out</span>}
        </Button>
      </div>
    </div>
  )
}

export function MobileSidebar() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0">
        <DashboardSidebar className="border-r-0 h-full" />
      </SheetContent>
    </Sheet>
  )
}
