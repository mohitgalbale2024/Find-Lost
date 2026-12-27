import { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, UserCog, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { listUsers, updateUser } from "@/services/adminService";
import { useAuth } from "@/context/AuthContext";
import { formatDate, initials } from "@/lib/format";
import type { Pagination as PaginationType, User } from "@/types";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [q, setQ] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listUsers({ page, limit: 10, q: q || undefined });
      setUsers(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, q]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const patch = async (id: string, input: { role?: User["role"]; isActive?: boolean }) => {
    setBusyId(id);
    // Optimistic update, reconciled on failure.
    setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, ...input } : u)));
    try {
      const updated = await updateUser(id, input);
      setUsers((prev) => prev.map((u) => (u._id === id ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
      void load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Users</h1>
          <p className="mt-1 text-[14px] text-[hsl(var(--muted-foreground))]">
            Manage roles and account access across the platform.
          </p>
        </div>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
          <Input
            placeholder="Search by name or email…"
            className="pl-10"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--destructive))]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[72px] rounded-card" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try a different search term." />
      ) : (
        <>
          <Card className="overflow-hidden hover:translate-y-0">
            <CardContent className="p-0">
              <div className="hidden grid-cols-[1.6fr_2fr_1fr_1fr_1.2fr] gap-4 border-b border-border px-5 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))] lg:grid">
                <span>User</span>
                <span>Email</span>
                <span>Role</span>
                <span>Joined</span>
                <span className="text-right">Active</span>
              </div>

              <div className="divide-y divide-border">
                {users.map((u) => (
                  <div
                    key={u._id}
                    className="grid grid-cols-1 gap-3 px-5 py-4 lg:grid-cols-[1.6fr_2fr_1fr_1fr_1.2fr] lg:items-center lg:gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={u.avatarUrl} alt={u.name} />
                        <AvatarFallback>{initials(u.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[hsl(var(--foreground))]">{u.name}</p>
                        {me?._id === u._id && <p className="text-[11px] text-[hsl(var(--muted-foreground))]">You</p>}
                      </div>
                    </div>

                    <p className="truncate text-[13px] text-[hsl(var(--muted-foreground))]">{u.email}</p>

                    <div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild disabled={busyId === u._id}>
                          <button className="inline-flex">
                            <Badge variant={u.role === "admin" ? "ai" : "secondary"} className="cursor-pointer capitalize">
                              {u.role === "admin" && <ShieldCheck className="mr-1 h-3 w-3" />}
                              {u.role}
                            </Badge>
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuLabel>Set role</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => patch(u._id, { role: "user" })}>
                            <UserCog /> User
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => patch(u._id, { role: "admin" })}
                            disabled={me?._id === u._id}
                          >
                            <ShieldCheck /> Admin
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <p className="text-[13px] text-[hsl(var(--muted-foreground))]">{formatDate(u.createdAt)}</p>

                    <div className="flex items-center lg:justify-end">
                      <Switch
                        checked={u.isActive}
                        disabled={me?._id === u._id || busyId === u._id}
                        onCheckedChange={(checked) => patch(u._id, { isActive: checked })}
                        aria-label={`Toggle active for ${u.name}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
