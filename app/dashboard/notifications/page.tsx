"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertCircle,
  Gift,
  MessageSquare,
  Search,
  Loader2,
  Inbox,
  type LucideIcon
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabase"
import { useSession } from "@/components/providers/SessionProvider"

interface Notification {
  id: number
  user_id: string
  message: string
  type: string
  is_read: boolean
  created_at: string
  related_item_id?: number
  related_type?: string
}

const typeIcons: Record<string, LucideIcon> = {
  match: Gift,
  message: MessageSquare,
  alert: AlertCircle,
  search: Search,
  info: Bell,
}

const typeColors: Record<string, string> = {
  match: "text-green-500 bg-green-500/10",
  message: "text-blue-500 bg-blue-500/10",
  alert: "text-orange-500 bg-orange-500/10",
  search: "text-purple-500 bg-purple-500/10",
  info: "text-muted-foreground bg-muted",
}

const fallbackNotifications: Notification[] = [
  {
    id: 1,
    user_id: "",
    message: "A new potential match has been found for your lost Black Wallet. Confidence: 92%",
    type: "match",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: 2,
    user_id: "",
    message: "Sarah Johnson sent you a message about your reported item",
    type: "message",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 3,
    user_id: "",
    message: "Your report for iPhone 15 Pro has been approved and is now live",
    type: "info",
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: 4,
    user_id: "",
    message: "New items matching your search 'laptop' were found nearby",
    type: "search",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 5,
    user_id: "",
    message: "Reminder: Please update the status of your reported lost item",
    type: "alert",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: 6,
    user_id: "",
    message: "Welcome to Finding AI! Start by reporting a lost or found item",
    type: "info",
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
]

function formatTimeAgo(dateStr: string): string {
  const now = new Date().getTime()
  const then = new Date(dateStr).getTime()
  const diff = now - then
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`
  if (days < 7) return `${days} day${days !== 1 ? "s" : ""} ago`
  return new Date(dateStr).toLocaleDateString()
}

export default function NotificationsPage() {
  const { user } = useSession()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all")

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications(fallbackNotifications)
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error

      if (!data || data.length === 0) {
        setNotifications(fallbackNotifications)
      } else {
        setNotifications(data as Notification[])
      }
    } catch (error) {
      console.error("Error fetching notifications:", error)
      setNotifications(fallbackNotifications)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const markAsRead = async (id: number) => {
    const notif = notifications.find((n) => n.id === id)
    if (!notif || notif.is_read) return

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    )
    if (user && notif.id.toString().length <= 8 && Number.isInteger(notif.id)) {
      try {
        await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("id", id)
      } catch (e) {
        console.error("Failed to mark notification read:", e)
      }
    }
  }

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    if (user) {
      try {
        await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("is_read", false)
      } catch (e) {
        console.error("Failed to mark all read:", e)
      }
    }
  }

  const clearAll = async () => {
    if (user) {
      try {
        await supabase
          .from("notifications")
          .delete()
          .neq("id", 0)
      } catch (e) {
        console.error("Failed to clear notifications:", e)
      }
    }
    setNotifications([])
  }

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.is_read
    if (filter === "read") return n.is_read
    return true
  })

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
            <Bell className="h-7 w-7 text-primary" />
            Notifications
          </h1>
          <p className="text-muted-foreground mt-1">
            You have {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notifications..."
              className="pl-10"
            />
          </div>
          <Button variant="outline" size="sm" onClick={markAllAsRead} disabled={unreadCount === 0}>
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all read
          </Button>
          <Button variant="outline" size="sm" onClick={clearAll} disabled={notifications.length === 0}>
            <Trash2 className="mr-2 h-4 w-4" />
            Clear
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {(["all", "unread", "read"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
            <Badge variant="secondary" className="ml-2">
              {f === "all"
                ? notifications.length
                : f === "unread"
                ? unreadCount
                : notifications.length - unreadCount}
            </Badge>
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center justify-between">
            <span>Inbox</span>
            {unreadCount > 0 && (
              <Badge variant="destructive">{unreadCount} new</Badge>
            )}
          </CardTitle>
          <CardDescription>
            Stay updated with matches, messages, and account activity
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="p-4 rounded-full bg-muted mb-4">
                <Inbox className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-1">No notifications</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                {filter === "unread"
                  ? "You're all caught up! No unread notifications."
                  : filter === "read"
                  ? "No read notifications yet."
                  : "You're all set. We'll notify you here when something new happens."}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((notif) => {
                const Icon = typeIcons[notif.type] || Bell
                const colorClass = typeColors[notif.type] || typeColors.info
                return (
                  <div
                    key={notif.id}
                    onClick={() => markAsRead(notif.id)}
                    className={cn(
                      "flex items-start gap-4 py-4 px-1 cursor-pointer transition-colors hover:bg-accent/40 rounded-lg -mx-1 px-3",
                      !notif.is_read && "bg-accent/20 hover:bg-accent/30"
                    )}
                  >
                    <div
                      className={cn(
                        "flex-shrink-0 p-2.5 rounded-lg",
                        colorClass
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge
                            variant="outline"
                            className="text-xs capitalize"
                          >
                            {notif.type}
                          </Badge>
                          {!notif.is_read && (
                            <span className="inline-flex items-center">
                              <span className="h-2 w-2 rounded-full bg-primary" />
                              <span className="sr-only">Unread</span>
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                          {formatTimeAgo(notif.created_at)}
                        </span>
                      </div>
                      <p className={cn(
                        "text-sm leading-relaxed",
                        !notif.is_read ? "font-medium" : "text-muted-foreground"
                      )}>
                        {notif.message}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
