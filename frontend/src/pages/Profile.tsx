import { useState, type FormEvent } from "react";
import { Mail, ShieldCheck, TriangleAlert, UserCog, KeyRound, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/context/AuthContext";
import { updateProfile, changePassword } from "@/services/authService";
import { formatDate, initials } from "@/lib/format";
import { ApiError } from "@/lib/api";

function Banner({ error, message }: { error: string; message: string }) {
  if (error) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--destructive))]">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }
  if (message) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--success))/0.25] bg-[hsl(var(--success))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--success))]">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
    );
  }
  return null;
}

export default function Profile() {
  const { user, setUser } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileErr("");
    setProfileMsg("");
    setProfileLoading(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
        department: department.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
      });
      setUser(updated);
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : "Could not update profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwErr("");
    setPwMsg("");
    if (newPassword.length < 8) {
      setPwErr("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirm) {
      setPwErr("Passwords do not match.");
      return;
    }
    setPwLoading(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setPwMsg("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
    } catch (err) {
      setPwErr(err instanceof ApiError ? err.message : "Could not change password.");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Profile</h1>
        <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">Manage your account details and password.</p>
      </div>

      {/* Identity summary */}
      <Card className="hover:translate-y-0">
        <CardContent className="flex flex-col items-center gap-5 p-6 pt-6 sm:flex-row sm:items-center">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user?.avatarUrl} alt={user?.name} />
            <AvatarFallback className="text-[22px]">{initials(user?.name)}</AvatarFallback>
          </Avatar>
          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-[19px] font-bold text-[hsl(var(--foreground))]">{user?.name}</h2>
              <Badge variant={user?.role === "admin" ? "ai" : "secondary"} className="capitalize">
                {user?.role === "admin" && <ShieldCheck className="mr-1 h-3 w-3" />}
                {user?.role}
              </Badge>
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-[hsl(var(--muted-foreground))]">
              <Mail className="h-3.5 w-3.5" /> {user?.email}
            </p>
            <p className="mt-0.5 text-[12px] text-[hsl(var(--muted-foreground))]">
              Member since {formatDate(user?.createdAt)}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* Profile form */}
        <Card className="hover:translate-y-0">
          <CardContent className="p-6 pt-6">
            <div className="mb-5 flex items-center gap-2">
              <UserCog className="h-4 w-4 text-[hsl(var(--primary))]" />
              <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">Account details</h2>
            </div>
            <form onSubmit={saveProfile} className="space-y-4">
              <Banner error={profileErr} message={profileMsg} />
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91…" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="CSE, 3rd year" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="avatar">Avatar image URL</Label>
                <Input id="avatar" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://…" />
              </div>
              <Button type="submit" disabled={profileLoading}>
                {profileLoading && <Spinner />}
                {profileLoading ? "Saving…" : "Save changes"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Password form */}
        <Card className="hover:translate-y-0">
          <CardContent className="p-6 pt-6">
            <div className="mb-5 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[hsl(var(--primary))]" />
              <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">Change password</h2>
            </div>
            <form onSubmit={savePassword} className="space-y-4">
              <Banner error={pwErr} message={pwMsg} />
              <div className="space-y-2">
                <Label htmlFor="current">Current password</Label>
                <Input
                  id="current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new">New password</Label>
                <Input
                  id="new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmpw">Confirm new password</Label>
                <Input
                  id="confirmpw"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={pwLoading}>
                {pwLoading && <Spinner />}
                {pwLoading ? "Updating…" : "Update password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
