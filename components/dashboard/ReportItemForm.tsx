"use client"

import { useState, useCallback } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Upload,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabase"
import { useSession } from "@/components/providers/SessionProvider"

// Define schema
const reportItemSchema = z.object({
  itemName: z.string().min(2, "Item name is required"),
  category: z.string().min(1, "Please select a category"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  color: z.string().min(2, "Color is required"),
  brand: z.string().optional(),
  dateLost: z.string().min(1, "Date is required"),
  time: z.string().min(1, "Time is required"),
  building: z.string().min(2, "Building is required"),
  location: z.string().min(5, "Location details are required"),
  reward: z.string().optional(),
  images: z.array(z.any()).optional(),
})

type ReportItemFormValues = z.infer<typeof reportItemSchema>

// Categories
const categories = [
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

interface ReportItemFormProps {
  type: "lost" | "found"
}

export function ReportItemForm({ type }: ReportItemFormProps) {
  const [images, setImages] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<ReportItemFormValues>({
    resolver: zodResolver(reportItemSchema),
    defaultValues: {
      itemName: "",
      category: "",
      description: "",
      color: "",
      brand: "",
      dateLost: "",
      time: "",
      building: "",
      location: "",
      reward: "",
      images: [],
    },
  })

  // Handle drag and drop
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }, [])

  const handleFiles = (files: File[]) => {
    files.forEach((file) => {
      if (file.type.startsWith("image/")) {
        const reader = new FileReader()
        reader.onload = (e) => {
          const result = e.target?.result as string
          setImages((prev) => [...prev, result])
        }
        reader.readAsDataURL(file)
      }
    })
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const { user, isGuest } = useSession();

  const onSubmit = async (data: ReportItemFormValues) => {
    console.log("Form submitted:", { ...data, images });
    if (!user) {
      alert("Please sign in to submit a report!");
      return;
    }
    
    if (isGuest) {
      alert("Guest Mode: Submitting real reports is disabled. Please create an account to submit a report.");
      return;
    }

    try {
      const insertData: Record<string, unknown> = {
        user_id: user.id,
        item_name: data.itemName,
        category: data.category,
        description: data.description,
        color: data.color,
        brand: data.brand,
        building: data.building,
        location: data.location,
        images: images.length > 0 ? images : null,
      };

      if (type === "lost") {
        insertData.date_lost = data.dateLost;
        insertData.time_lost = data.time;
        insertData.reward = data.reward;
      } else {
        insertData.date_found = data.dateLost;
        insertData.time_found = data.time;
      }

      const tableName = type === "lost" ? "lost_items" : "found_items";
      const { data: insertedData, error } = await supabase
        .from(tableName)
        .insert(insertData)
        .select()
        .single();

      if (error || !insertedData) {
        console.error("Error submitting report:", error);
        alert(`Error submitting report: ${error?.message}`);
      } else {
        // Trigger server-side embedding generation
        const { generateAndUpdateEmbedding } = await import('@/app/dashboard/report-item-actions');
        // Do not block the UI or fail the report if the embedding fails
        generateAndUpdateEmbedding(type, insertedData.id).catch(console.error);

        alert("Report submitted successfully!");
      }
    } catch (err) {
      console.error("Unexpected error:", err);
      alert("An unexpected error occurred. Please try again.");
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>
            Report {type === "lost" ? "Lost" : "Found"} Item
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="itemName">Item Name *</Label>
                <Input
                  id="itemName"
                  placeholder="e.g. Black Leather Wallet"
                  {...register("itemName")}
                />
                {errors.itemName && (
                  <p className="text-sm text-destructive">{errors.itemName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select
                  onValueChange={(value) => setValue("category", value)}
                  defaultValue=""
                >
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat.toLowerCase()}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && (
                  <p className="text-sm text-destructive">{errors.category.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Detailed description of the item..."
                rows={4}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="color">Color *</Label>
                <Input
                  id="color"
                  placeholder="e.g. Black, Blue, Silver"
                  {...register("color")}
                />
                {errors.color && (
                  <p className="text-sm text-destructive">{errors.color.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand">Brand (Optional)</Label>
                <Input
                  id="brand"
                  placeholder="e.g. Apple, Nike, Gucci"
                  {...register("brand")}
                />
              </div>
            </div>

            {/* Date/Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateLost">
                  Date {type === "lost" ? "Lost" : "Found"} *
                </Label>
                <Input
                  id="dateLost"
                  type="date"
                  {...register("dateLost")}
                />
                {errors.dateLost && (
                  <p className="text-sm text-destructive">{errors.dateLost.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Time *</Label>
                <Input
                  id="time"
                  type="time"
                  {...register("time")}
                />
                {errors.time && (
                  <p className="text-sm text-destructive">{errors.time.message}</p>
                )}
              </div>
            </div>

            {/* Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="building">Building *</Label>
                <Input
                  id="building"
                  placeholder="e.g. Student Center, Library"
                  {...register("building")}
                />
                {errors.building && (
                  <p className="text-sm text-destructive">{errors.building.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Specific Location *</Label>
                <Input
                  id="location"
                  placeholder="e.g. 2nd floor, near the entrance"
                  {...register("location")}
                />
                {errors.location && (
                  <p className="text-sm text-destructive">{errors.location.message}</p>
                )}
              </div>
            </div>

            {/* Reward (only for lost items) */}
            {type === "lost" && (
              <div className="space-y-2">
                <Label htmlFor="reward">Reward (Optional)</Label>
                <Input
                  id="reward"
                  placeholder="e.g. $50, Coffee gift card"
                  {...register("reward")}
                />
              </div>
            )}

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Images (Optional, drag and drop)</Label>
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={cn(
                  "border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <input
                  id="file-input"
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFiles(Array.from(e.target.files || []))}
                />
                <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">
                  {isDragging ? "Drop images here" : "Drag and drop images here, or click to select"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Supports: JPG, PNG, GIF, WEBP
                </p>
              </div>
              {/* Preview images */}
              {images.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {images.map((src, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={src}
                        alt={`Preview ${idx + 1}`}
                        className="h-24 w-24 object-cover rounded-lg border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 flex gap-2">
              <Button type="submit" className="w-full md:w-auto">
                Submit Report
              </Button>
              <Button type="button" variant="outline" className="w-full md:w-auto">
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
