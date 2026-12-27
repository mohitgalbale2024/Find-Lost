import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail, PackageSearch, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container flex flex-1 items-center justify-center py-16">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[12px] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">
            <PackageSearch className="h-5 w-5" />
          </div>
          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">Welcome back</h1>
          <p className="mt-1.5 text-[13.5px] text-[hsl(var(--muted-foreground))]">
            Sign in to track your reports and AI matches.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-card border border-border bg-card p-6 shadow-card"
        >
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3 py-2.5 text-[13px] text-[hsl(var(--destructive))]">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@campus.edu"
                  className="pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <Button type="submit" className="mt-6 w-full" disabled={loading}>
            {loading && <Spinner />}
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-[13.5px] text-[hsl(var(--muted-foreground))]">
          New here?{" "}
          <Link to="/register" className="font-semibold text-[hsl(var(--primary))] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
