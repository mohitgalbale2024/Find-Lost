"use client"

import { DashboardSidebar, MobileSidebar } from "@/components/dashboard/sidebar"
import { TopNavbar } from "@/components/dashboard/top-nav"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useSession } from "@/components/providers/SessionProvider"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { isGuest } = useSession();

  return (
    <TooltipProvider>
      <div className="min-h-screen flex flex-col">
        {isGuest && (
          <div className="bg-amber-500 text-amber-950 px-4 py-2 text-center text-sm font-semibold sticky top-0 z-50 shadow-md">
            Guest Mode — Test Data Only. Real reporting and messaging are disabled.
          </div>
        )}
        <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        <div className="hidden md:flex">
          <DashboardSidebar />
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navbar */}
          <div className="flex items-center h-16 border-b bg-background px-4 sm:px-6 lg:px-8 md:hidden">
            <MobileSidebar />
            <div className="ml-3 flex items-center gap-2">
              <span className="text-lg font-bold">Finding AI</span>
            </div>
          </div>
          <TopNavbar />
          {/* Main Content */}
          <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
      </div>
    </TooltipProvider>
  )
}
