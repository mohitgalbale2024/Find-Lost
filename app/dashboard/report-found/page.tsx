import { ReportItemForm } from "@/components/dashboard/ReportItemForm"
import { ProtectedRoute } from "@/components/providers/ProtectedRoute"

export default function ReportFoundItemPage() {
  return (
    <ProtectedRoute>
      <ReportItemForm type="found" />
    </ProtectedRoute>
  )
}
