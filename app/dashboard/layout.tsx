"use client"

import { DashboardSidebar, MobileSidebar } from "@/components/dashboard/sidebar"
import { TopNavbar } from "@/components/dashboard/top-nav"
import { TooltipProvider } from "@/components/ui/tooltip"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <TooltipProvider>
      <div className="min-h-screen flex">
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
    </TooltipProvider>
  )
}
