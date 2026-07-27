import { MapPin } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side: Illustration/Branding */}
      <div className="hidden lg:flex bg-gradient-to-br from-blue-600 to-purple-700 flex-col justify-between p-12 text-white">
        <Link href="/" className="flex items-center gap-2">
          <MapPin className="h-8 w-8" />
          <span className="text-2xl font-bold">Finding AI</span>
        </Link>
        <div>
          <h2 className="text-4xl font-bold mb-4">Reunite with your lost items</h2>
          <p className="text-lg opacity-90">
            Join thousands of users finding their belongings with AI-powered matching.
          </p>
        </div>
        <div className="text-sm opacity-75">
          © 2025 Finding AI. All rights reserved.
        </div>
      </div>
      {/* Right Side: Forms */}
      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>
    </div>
  );
}
