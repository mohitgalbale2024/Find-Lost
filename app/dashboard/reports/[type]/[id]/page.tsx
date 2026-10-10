"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, MapPin, FileText, Calendar, Clock, DollarSign, Palette, Building, X } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabase"
import { findUnifiedMatches, SuggestedMatch, MatchItem } from "@/lib/ai"
import Link from "next/link"
import { useSession } from "@/components/providers/SessionProvider"

interface ItemDetails {
  id?: number | string
  item_name?: string
  status?: string
  description?: string
  category?: string
  color?: string
  brand?: string
  reward?: string
  building?: string
  location?: string
  date_lost?: string
  date_found?: string
  time_lost?: string
  time_found?: string
  images?: string[]
}

export default function ItemDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [item, setItem] = useState<ItemDetails | null>(null)
  const [suggestedMatches, setSuggestedMatches] = useState<SuggestedMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const { type, id } = params
  const { isGuest } = useSession()

  useEffect(() => {
    const fetchItem = async () => {
      setLoading(true)
      if (isGuest && (id === '1' || id === '2')) {
        const mockItem = id === '1' 
          ? { id: '1', item_name: 'Blue Backpack', status: 'Open', description: 'A blue backpack left in the library', category: 'Bags', color: 'Blue', building: 'Library', location: 'Second floor reading room', date_lost: '2023-10-01', time_lost: '10:00 AM' }
          : { id: '2', item_name: 'Car Keys', status: 'Open', description: 'Found a set of car keys on a red lanyard', category: 'Keys', color: 'Silver', building: 'Student Center', location: 'Near the cafeteria entrance', date_found: '2023-10-02', time_found: '11:00 AM' };
        setItem(mockItem);
        setSuggestedMatches([{ id: 'mock-1', type: type === 'lost' ? 'found' : 'lost', item: { id: 'mock-1', item_name: 'Keys', description: 'Keys found' } as MatchItem, confidenceScore: 0.85 }]);
        setLoading(false);
        return;
      }

      const table = type === "lost" ? "lost_items" : "found_items"
      const { data } = await supabase.from(table).select("*").eq("id", id).single()
      setItem(data)
      
      if (data) {
        // We only show suggested matches for the opposite item type
        const matches = await findUnifiedMatches(data, type as "lost" | "found")
        setSuggestedMatches(matches)
      }
      
      setLoading(false)
    }

    if (id && type) {
      fetchItem()
    }
  }, [id, type, isGuest])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading item details...</p>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Item not found!</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => router.back()} className="w-fit mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Reports
      </Button>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{item.item_name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant={type === "lost" ? "destructive" : "default"}>
              {type === "lost" ? "Lost Item" : "Found Item"}
            </Badge>
            <Badge variant="outline">{item.status || "Open"}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Item Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {item.description && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Description</p>
                  <p className="text-sm">{item.description}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {item.category && (
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Category</p>
                      <p className="text-sm">{item.category}</p>
                    </div>
                  </div>
                )}

                {item.color && (
                  <div className="flex items-center gap-2">
                    <Palette className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Color</p>
                      <p className="text-sm">{item.color}</p>
                    </div>
                  </div>
                )}

                {item.brand && (
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Brand</p>
                      <p className="text-sm">{item.brand}</p>
                    </div>
                  </div>
                )}

                {item.reward && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Reward</p>
                      <p className="text-sm">{item.reward}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Location & Date</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {item.building && (
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Building</p>
                    <p className="text-sm">{item.building}</p>
                  </div>
                </div>
              )}

              {item.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Location Details</p>
                    <p className="text-sm">{item.location}</p>
                  </div>
                </div>
              )}

              {(item.date_lost || item.date_found) && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Date</p>
                    <p className="text-sm">
                      {type === "lost" ? item.date_lost : item.date_found}
                    </p>
                  </div>
                </div>
              )}

              {(item.time_lost || item.time_found) && (
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Time</p>
                    <p className="text-sm">
                      {type === "lost" ? item.time_lost : item.time_found}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {item.images && item.images.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Images</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {item.images.map((img: string, i: number) => (
                    <img
                      key={i}
                      src={img}
                      alt="Item"
                      className="rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => setSelectedImage(img)}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {suggestedMatches.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Suggested Matches</CardTitle>
                <CardDescription>Potentially similar items</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {suggestedMatches.map((match) => {
                  let matchLabel = "Related item";
                  let badgeColor = "bg-secondary text-secondary-foreground";
                  
                  if (match.confidenceScore >= 0.7) {
                    matchLabel = "High similarity";
                    badgeColor = "text-green-600 border-green-600 bg-green-50";
                  } else if (match.confidenceScore >= 0.5) {
                    matchLabel = "Potential match";
                    badgeColor = "text-amber-600 border-amber-600 bg-amber-50";
                  }
                  
                  const hasImage = match.item.images && match.item.images.length > 0;

                  return (
                    <Link key={match.id} href={`/dashboard/reports/${match.type}/${match.id}`} className="block border p-3 rounded-md hover:bg-muted/50 transition-colors">
                      <div className="flex gap-4">
                        {hasImage && (
                           <div className="flex-shrink-0 w-16 h-16 bg-muted rounded-md overflow-hidden">
                             <img src={match.item.images?.[0]} alt="Match image" className="w-full h-full object-cover" />
                           </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <p className="text-sm font-medium truncate">{match.item.item_name}</p>
                              <p className="text-xs text-muted-foreground">{match.item.category} • {match.item.date_lost || match.item.date_found}</p>
                            </div>
                            <Badge variant="outline" className={badgeColor + " flex-shrink-0"}>
                              {matchLabel}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Full screen image modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 text-white hover:bg-white/20"
            onClick={() => setSelectedImage(null)}
          >
            <X className="h-6 w-6" />
          </Button>
          <img
            src={selectedImage}
            alt="Full screen"
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}
