"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useSession } from "@/components/providers/SessionProvider"
import { useRouter } from "next/navigation"
import { useTheme } from "@/components/theme-provider"

export default function SettingsPage() {
  const { signOut } = useSession()
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  // Notification preferences
  const [emailNotifications, setEmailNotifications] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("emailNotifications") !== "false"
    }
    return true
  })
  const [pushNotifications, setPushNotifications] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("pushNotifications") === "true"
    }
    return false
  })
  const [profileVisible, setProfileVisible] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("profileVisible") !== "false"
    }
    return true
  })

  // Save preferences to localStorage when they change
  useEffect(() => {
    localStorage.setItem("emailNotifications", String(emailNotifications))
  }, [emailNotifications])
  useEffect(() => {
    localStorage.setItem("pushNotifications", String(pushNotifications))
  }, [pushNotifications])
  useEffect(() => {
    localStorage.setItem("profileVisible", String(profileVisible))
  }, [profileVisible])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>Update your profile information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" placeholder="Enter your name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="Enter your email" />
            </div>
            <Button>Save Changes</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Settings</CardTitle>
            <CardDescription>Manage your account preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Email Notifications</p>
                <p className="text-sm text-muted-foreground">Receive email updates about matches</p>
              </div>
              <Switch 
                checked={emailNotifications}
                onCheckedChange={setEmailNotifications}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Push Notifications</p>
                <p className="text-sm text-muted-foreground">Receive push notifications</p>
              </div>
              <Switch 
                checked={pushNotifications}
                onCheckedChange={setPushNotifications}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Theme Preference</CardTitle>
            <CardDescription>Choose your preferred theme</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button 
                variant={theme === "light" ? "default" : "outline"}
                onClick={() => setTheme("light")}
              >
                Light
              </Button>
              <Button 
                variant={theme === "dark" ? "default" : "outline"}
                onClick={() => setTheme("dark")}
              >
                Dark
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Privacy Settings</CardTitle>
            <CardDescription>Manage your privacy preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Profile Visibility</p>
                <p className="text-sm text-muted-foreground">Allow others to see your profile</p>
              </div>
              <Switch 
                checked={profileVisible}
                onCheckedChange={setProfileVisible}
              />
            </div>
            <Button 
              variant="destructive" 
              onClick={async () => {
                await signOut()
                router.push("/")
              }}
            >
              Log Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
