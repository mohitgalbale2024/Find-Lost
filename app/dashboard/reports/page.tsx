"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/lib/supabase"

interface RecentReport {
  id: string
  itemId: number
  itemType: string
  title: string
  type: string
  status: string
  date: string
}

export default function ReportsPage() {
  const [recentReports, setRecentReports] = useState<RecentReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: lostItems } = await supabase
          .from("lost_items")
          .select("*")
          .order("created_at", { ascending: false })

        const { data: foundItems } = await supabase
          .from("found_items")
          .select("*")
          .order("created_at", { ascending: false })

        const allItems = [
          ...(lostItems || []).map((item) => ({ ...item, type: "Lost" })),
          ...(foundItems || []).map((item) => ({ ...item, type: "Found" })),
        ].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )

        setRecentReports(
          allItems.map((item, idx) => ({
            id: `#RP${1248 + idx}`,
            itemId: item.id,
            itemType: item.type.toLowerCase(),
            title: item.item_name,
            type: item.type,
            status: item.status || "Open",
            date: "Just now",
          }))
        )
      } catch (err) {
        console.error("Error fetching reports:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground mt-1">View and manage your lost and found reports</p>
      </div>

      {loading ? (
        <div className="text-center py-10 text-muted-foreground">Loading reports...</div>
      ) : (
        <div className="space-y-4">
          {recentReports.map((report, i) => (
            <Link
              key={i}
              href={`/dashboard/reports/${report.itemType}/${report.itemId}`}
              className="block hover:opacity-90 transition-opacity"
            >
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{report.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{report.id}</span>
                        <Badge variant={report.type === "Lost" ? "destructive" : "default"} className="text-xs">
                          {report.type}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {report.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{report.date}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
