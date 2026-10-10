"use client"

import Link from "next/link"
import { useState, useEffect, useRef } from "react"
import { Search, Filter, MapPin, Calendar, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { supabase } from "@/lib/supabase"
import { useSession } from "@/components/providers/SessionProvider"

// Categories and buildings for filters
const categories = [
  "All",
  "Electronics",
  "Clothing",
  "Accessories",
  "Documents",
  "Keys",
  "Wallets",
  "Bags",
  "Books",
  "Other",
]

const buildings = [
  "All",
  "Student Center",
  "Library",
  "Science Building",
  "Arts Hall",
  "Gym",
  "Dormitory A",
  "Dormitory B",
]

const statuses = ["All", "Open", "Matched", "Closed"]
const types = ["All", "Lost", "Found"]

const ITEMS_PER_PAGE = 12

interface SearchItem {
  id: number | string
  type: string
  itemName: string
  description?: string
  category?: string
  building?: string
  status?: string
  date?: string
  time?: string
  color?: string
  created_at: string
}

export default function SearchPage() {
  const [allItems, setAllItems] = useState<SearchItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedBuilding, setSelectedBuilding] = useState("All")
  const [selectedStatus, setSelectedStatus] = useState("All")
  const [selectedType, setSelectedType] = useState("All")
  const [selectedDate, setSelectedDate] = useState("")
  const [currentPage, setCurrentPage] = useState(1)

  const [, startTransition] = useState(false);
  const [semanticResults, setSemanticResults] = useState<SearchItem[] | null>(null);
  const searchRequestId = useRef(0);
  const { isGuest } = useSession();

  // Fetch all items from Supabase initially
  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true)
      if (isGuest) {
        setAllItems([
          { id: '1', type: 'Lost', itemName: 'Blue Backpack', category: 'Bags', building: 'Library', date: '2023-10-01', time: '10:00 AM', status: 'Open', created_at: new Date().toISOString() },
          { id: '2', type: 'Found', itemName: 'Car Keys', category: 'Keys', building: 'Student Center', date: '2023-10-02', time: '11:00 AM', status: 'Open', created_at: new Date().toISOString() },
        ])
        setLoading(false)
        return
      }

      try {
        const [lostRes, foundRes] = await Promise.all([
          supabase.from("lost_items").select("*"),
          supabase.from("found_items").select("*")
        ])

        const lostItems = lostRes.data || []
        const foundItems = foundRes.data || []

        // Combine and normalize items
        const combined = [
          ...lostItems.map(item => ({
            ...item,
            type: "Lost",
            itemName: item.item_name,
            date: item.date_lost,
            time: item.time_lost,
          })),
          ...foundItems.map(item => ({
            ...item,
            type: "Found",
            itemName: item.item_name,
            date: item.date_found,
            time: item.time_found,
          }))
        ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

        setAllItems(combined)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchItems()
  }, [isGuest])

  // Handle semantic search debouncing
  useEffect(() => {
    searchRequestId.current += 1;
    const currentRequestId = searchRequestId.current;

    if (!searchQuery.trim()) {
      setSemanticResults(null);
      return;
    }
    const timeoutId = setTimeout(async () => {
      startTransition(true);
      if (isGuest) {
        // Mock semantic search for guests
        if (currentRequestId === searchRequestId.current) {
          const lowerQuery = searchQuery.toLowerCase();
          setSemanticResults(
            allItems.filter(item => 
              item.itemName.toLowerCase().includes(lowerQuery) || 
              (item.description && item.description.toLowerCase().includes(lowerQuery))
            )
          );
          startTransition(false);
        }
        return;
      }

      try {
        const { performSemanticSearch } = await import("./search-actions");
        const result = await performSemanticSearch(searchQuery);
        
        // Only update if this is still the latest request
        if (currentRequestId === searchRequestId.current) {
          if (result.ok && result.data) {
            setSemanticResults(result.data);
          } else {
            setSemanticResults([]);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (currentRequestId === searchRequestId.current) {
          startTransition(false);
        }
      }
    }, 500);
    
    return () => clearTimeout(timeoutId);
  }, [searchQuery, isGuest, allItems]);

  // Filter items
  const sourceItems = searchQuery.trim() && semanticResults ? semanticResults : allItems;
  const filteredItems = sourceItems.filter((item) => {
    // If we're using semantic results, we don't need to do keyword filtering again here
    const matchesSearch = searchQuery.trim() && semanticResults ? true :
      item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
    
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory
    const matchesBuilding = selectedBuilding === "All" || item.building === selectedBuilding
    const matchesStatus = selectedStatus === "All" || (item.status && item.status.toLowerCase() === selectedStatus.toLowerCase())
    const matchesType = selectedType === "All" || item.type === selectedType
    const matchesDate = !selectedDate || item.date === selectedDate
    return matchesSearch && matchesCategory && matchesBuilding && matchesStatus && matchesType && matchesDate
  })

  // Pagination
  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  const resetFilters = () => {
    setSearchQuery("")
    setSelectedCategory("All")
    setSelectedBuilding("All")
    setSelectedStatus("All")
    setSelectedType("All")
    setSelectedDate("")
    setCurrentPage(1)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Search Items</h1>
          <p className="text-muted-foreground mt-1">Find lost or found items on campus.</p>
        </div>
        <div className="flex gap-2">
          {/* Mobile Filters */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="md:hidden">
                <Filter className="mr-2 h-4 w-4" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                <Filters
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  selectedBuilding={selectedBuilding}
                  setSelectedBuilding={setSelectedBuilding}
                  selectedStatus={selectedStatus}
                  setSelectedStatus={setSelectedStatus}
                  selectedType={selectedType}
                  setSelectedType={setSelectedType}
                  selectedDate={selectedDate}
                  setSelectedDate={setSelectedDate}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Desktop Filters Sidebar */}
        <div className="hidden lg:block w-64 flex-shrink-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Filters
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Reset
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <Filters
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                selectedBuilding={selectedBuilding}
                setSelectedBuilding={setSelectedBuilding}
                selectedStatus={selectedStatus}
                setSelectedStatus={setSelectedStatus}
                selectedType={selectedType}
                setSelectedType={setSelectedType}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
              />
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-6">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by item name or description..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              className="pl-10"
            />
          </div>

          {/* Active Filters */}
          {(selectedCategory !== "All" ||
            selectedBuilding !== "All" ||
            selectedStatus !== "All" ||
            selectedType !== "All" ||
            selectedDate) && (
            <div className="flex flex-wrap gap-2">
              {selectedCategory !== "All" && (
                <Badge variant="secondary" className="gap-1">
                  Category: {selectedCategory}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => setSelectedCategory("All")}
                  />
                </Badge>
              )}
              {selectedBuilding !== "All" && (
                <Badge variant="secondary" className="gap-1">
                  Building: {selectedBuilding}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => setSelectedBuilding("All")}
                  />
                </Badge>
              )}
              {selectedStatus !== "All" && (
                <Badge variant="secondary" className="gap-1">
                  Status: {selectedStatus}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => setSelectedStatus("All")}
                  />
                </Badge>
              )}
              {selectedType !== "All" && (
                <Badge variant="secondary" className="gap-1">
                  Type: {selectedType}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => setSelectedType("All")}
                  />
                </Badge>
              )}
              {selectedDate && (
                <Badge variant="secondary" className="gap-1">
                  Date: {selectedDate}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => setSelectedDate("")}
                  />
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear all
              </Button>
            </div>
          )}

          {/* Loading state */}
          {loading ? (
            <Card className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
              <CardTitle>Loading items...</CardTitle>
            </Card>
          ) : (
            <>
              {/* Results Count */}
              <div className="text-sm text-muted-foreground">
                Showing {paginatedItems.length} of {filteredItems.length} results
              </div>

              {/* Card Grid */}
              {paginatedItems.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {paginatedItems.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <Card className="p-8 text-center">
                  <Search className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <CardTitle>No items found</CardTitle>
                  <CardDescription>
                    Try adjusting your search or filters to find what you&apos;re looking for.
                  </CardDescription>
                </Card>
              )}
            </>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Filters Component
function Filters({
  selectedCategory,
  setSelectedCategory,
  selectedBuilding,
  setSelectedBuilding,
  selectedStatus,
  setSelectedStatus,
  selectedType,
  setSelectedType,
  selectedDate,
  setSelectedDate,
}: {
  selectedCategory: string
  setSelectedCategory: (value: string) => void
  selectedBuilding: string
  setSelectedBuilding: (value: string) => void
  selectedStatus: string
  setSelectedStatus: (value: string) => void
  selectedType: string
  setSelectedType: (value: string) => void
  selectedDate: string
  setSelectedDate: (value: string) => void
}) {
  return (
    <>
      <div className="space-y-2">
        <label className="text-sm font-medium">Type</label>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger>
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            {types.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Category</label>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Building</label>
        <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
          <SelectTrigger>
            <SelectValue placeholder="Select building" />
          </SelectTrigger>
          <SelectContent>
            {buildings.map((building) => (
              <SelectItem key={building} value={building}>
                {building}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          Date
        </label>
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Status</label>
        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  )
}

// Item Card Component
function ItemCard({ item }: { item: SearchItem }) {
  return (
    <Link href={`/dashboard/reports/${item.type.toLowerCase()}/${item.id}`}>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base">{item.itemName}</CardTitle>
              <CardDescription className="flex items-center gap-2">
                <MapPin className="h-3 w-3" />
                {item.building}
              </CardDescription>
            </div>
            <Badge variant={item.type === "Lost" ? "destructive" : "default"}>
              {item.type}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
          <div className="flex flex-wrap gap-2">
            {item.category && (
              <Badge variant="outline" className="text-xs">
                {item.category}
              </Badge>
            )}
            {item.color && (
              <Badge variant="outline" className="text-xs">
                {item.color}
              </Badge>
            )}
            {item.date && (
              <Badge variant="outline" className="text-xs">
                {item.date}
              </Badge>
            )}
          </div>
          <div className="flex items-center justify-between pt-2">
            <Badge variant="secondary" className="capitalize">
              {item.status || "Open"}
            </Badge>
            <Button variant="ghost" size="sm" className="text-primary">
              View Details
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
