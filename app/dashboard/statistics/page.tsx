import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MapPin, FileText, TrendingUp, Users } from "lucide-react"

export default function StatisticsPage() {
  const stats = [
    {
      title: "Total Lost Items",
      value: "1,248",
      icon: MapPin,
      color: "text-blue-500",
    },
    {
      title: "Total Found Items",
      value: "987",
      icon: FileText,
      color: "text-purple-500",
    },
    {
      title: "Total Recovered Items",
      value: "654",
      icon: TrendingUp,
      color: "text-green-500",
    },
    {
      title: "Pending Claims",
      value: "123",
      icon: Users,
      color: "text-orange-500",
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Statistics</h1>
        <p className="text-muted-foreground mt-1">Overview of lost and found items</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
                </div>
                <div className={`p-3 rounded-lg bg-muted ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="h-80">
          <CardHeader>
            <CardTitle>Lost Items by Category</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center h-full text-muted-foreground">
            Chart placeholder
          </CardContent>
        </Card>

        <Card className="h-80">
          <CardHeader>
            <CardTitle>Found Items by Month</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center h-full text-muted-foreground">
            Chart placeholder
          </CardContent>
        </Card>

        <Card className="h-80 lg:col-span-2">
          <CardHeader>
            <CardTitle>Recovery Rate</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center h-full text-muted-foreground">
            Chart placeholder
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
