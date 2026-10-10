"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Plus, MapPin, Search, FileText, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabase"
import { useSession } from "@/components/providers/SessionProvider"

interface RecentReport {
  id: string
  itemId: number
  itemType: string
  title: string
  type: string
  status: string
  time: string
}

export default function DashboardPage() {
  const [recentReports, setRecentReports] = useState<RecentReport[]>([]);
  const [totalLostItems, setTotalLostItems] = useState(0);
  const [totalFoundItems, setTotalFoundItems] = useState(0);
  const { user, isGuest } = useSession();

  useEffect(() => {
    const fetchData = async () => {
      if (isGuest) {
        setRecentReports([
          { id: '#RP1248', itemId: 1, itemType: 'lost', title: 'Blue Backpack', type: 'Lost', status: 'Open', time: 'Just now' },
          { id: '#RP1249', itemId: 2, itemType: 'found', title: 'Car Keys', type: 'Found', status: 'Open', time: '2 hours ago' },
        ]);
        setTotalLostItems(42);
        setTotalFoundItems(38);
        return;
      }
      
      try {
        // Fetch recent lost items
        const { data: lostItems } = await supabase
          .from("lost_items")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(2);

        // Fetch recent found items
        const { data: foundItems } = await supabase
          .from("found_items")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(2);

        // Combine and sort all recent items
        const allItems = [
          ...(lostItems || []).map((item) => ({ ...item, type: "Lost" })),
          ...(foundItems || []).map((item) => ({ ...item, type: "Found" })),
        ].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        setRecentReports(
          allItems.map((item, idx) => ({
            id: `#RP${1248 + idx}`,
            itemId: item.id,
            itemType: item.type.toLowerCase(),
            title: item.item_name,
            type: item.type,
            status: item.status || "Open",
            time: "Just now",
          }))
        );

        // Count totals
        const { count: lostCount } = await supabase
          .from("lost_items")
          .select("*", { count: "exact", head: true });
        const { count: foundCount } = await supabase
          .from("found_items")
          .select("*", { count: "exact", head: true });

        setTotalLostItems(lostCount || 0);
        setTotalFoundItems(foundCount || 0);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, [user, isGuest]);

  const stats = [
    {
      title: "Total Lost Items",
      value: totalLostItems.toString(),
      change: "+12%",
      trend: "up",
      icon: MapPin,
      color: "text-blue-500",
    },
    {
      title: "Total Found Items",
      value: totalFoundItems.toString(),
      change: "+5%",
      trend: "up",
      icon: Search,
      color: "text-purple-500",
    },
    {
      title: "Reports Filed",
      value: (totalLostItems + totalFoundItems).toString(),
      change: "-3%",
      trend: "down",
      icon: FileText,
      color: "text-orange-500",
    },
    {
      title: "Matches Today",
      value: "47",
      change: "+8%",
      trend: "up",
      icon: TrendingUp,
      color: "text-green-500",
    },
  ];

  const recentActivity = [
    {
      user: "Sarah Johnson",
      action: "reported a lost wallet",
      time: "2 minutes ago",
      avatar: "SJ",
    },
    {
      user: "Michael Chen",
      action: "found a laptop",
      time: "15 minutes ago",
      avatar: "MC",
    },
    {
      user: "Emily Rodriguez",
      action: "matched a report",
      time: "1 hour ago",
      avatar: "ER",
    },
    {
      user: "David Kim",
      action: "updated a report",
      time: "2 hours ago",
      avatar: "DK",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back! Here&apos;s what&apos;s happening.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/dashboard/report-lost">
              <Plus className="mr-2 h-4 w-4" />
              Report Lost Item
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/report-found">
              <Search className="mr-2 h-4 w-4" />
              Report Found Item
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
                  <p className={cn("text-xs mt-1",
                    stat.trend === "up" ? "text-green-500" : "text-red-500"
                  )}>
                    {stat.change}
                  </p>
                </div>
                <div className={cn("p-3 rounded-lg bg-muted", stat.color)}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity & Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions from your community</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.map((activity, i) => (
              <div key={i} className="flex items-center gap-4">
                <Avatar className="h-9 w-9">
                  <AvatarImage src="" />
                  <AvatarFallback>{activity.avatar}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {activity.user}
                    <span className="text-muted-foreground font-normal ml-1">
                      {activity.action}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Reports */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>Latest items reported</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentReports.map((report, i) => (
              <Link
                key={i}
                href={`/dashboard/reports/${report.itemType}/${report.itemId}`}
                className="block hover:bg-muted rounded-lg p-2 transition-colors"
              >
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
                  <p className="text-xs text-muted-foreground">{report.time}</p>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
