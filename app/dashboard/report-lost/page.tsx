import { ReportItemForm } from "@/components/dashboard/ReportItemForm"
import { ProtectedRoute } from "@/components/providers/ProtectedRoute"

export default function ReportLostItemPage() {
  return (
    <ProtectedRoute>
      <ReportItemForm type="lost" />
    </ProtectedRoute>
  )
}
