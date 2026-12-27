import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Building2,
  Palette,
  Tag,
  Shapes,
  StickyNote,
  Phone,
  User as UserIcon,
  Sparkles,
  Handshake,
  TriangleAlert,
  ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PageLoader, Spinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ItemStatusBadge } from "@/components/common/StatusBadge";
import { MatchCard } from "@/components/common/MatchCard";
import { useAuth } from "@/context/AuthContext";
import { getItem, getItemMatches } from "@/services/itemService";
import { createClaim } from "@/services/claimService";
import { formatDate, formatDateTime, initials } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { Item, Match } from "@/types";

function DetailRow({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-[hsl(var(--muted-foreground))]">{label}</p>
        <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">{value}</p>
      </div>
    </div>
  );
}

export default function ItemDetails() {
  const { id = "" } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState<Item | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  // Claim form
  const [showClaim, setShowClaim] = useState(false);
  const [message, setMessage] = useState("");
  const [proof, setProof] = useState("");
  const [claimError, setClaimError] = useState("");
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    (async () => {
      try {
        const data = await getItem(id);
        if (!active) return;
        setItem(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Item not found.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated || !id) return;
    let active = true;
    getItemMatches(id)
      .then((m) => active && setMatches(m))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isAuthenticated, id]);

  const reporterId = typeof item?.reporter === "object" ? item.reporter._id : item?.reporter;
  const isOwner = Boolean(user && reporterId && user._id === reporterId);

  const submitClaim = async (e: FormEvent) => {
    e.preventDefault();
    setClaimError("");
    if (message.trim().length < 10) {
      setClaimError("Please describe why this item is yours (at least 10 characters).");
      return;
    }
    setClaimLoading(true);
    try {
      await createClaim({ itemId: id, message: message.trim(), proofDetails: proof.trim() || undefined });
      setClaimSuccess(true);
      setShowClaim(false);
    } catch (err) {
      setClaimError(err instanceof ApiError ? err.message : "Could not submit claim.");
    } finally {
      setClaimLoading(false);
    }
  };

  if (loading) return <PageLoader label="Loading item" />;

  if (error || !item) {
    return (
      <div className="container py-16">
        <EmptyState
          icon={TriangleAlert}
          title="Item not available"
          description={error || "This item could not be found."}
          action={
            <Button variant="outline" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" /> Go back
            </Button>
          }
        />
      </div>
    );
  }

  const isLost = item.type === "lost";
  const reporter = typeof item.reporter === "object" ? item.reporter : null;
  const attrs = item.ai?.attributes;

  return (
    <div className="container py-10">
      <Button variant="ghost" size="sm" className="mb-5 -ml-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Media + description */}
        <div>
          <div className="overflow-hidden rounded-card border border-border bg-[hsl(var(--muted))]">
            <div className="relative aspect-[4/3] w-full">
              {item.images?.[activeImage]?.url ? (
                <img
                  src={item.images[activeImage].url}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[hsl(var(--muted-foreground))]">
                  <ImageIcon className="h-10 w-10 opacity-40" />
                </div>
              )}
            </div>
          </div>

          {item.images?.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto">
              {item.images.map((img, i) => (
                <button
                  key={img.url + i}
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                    i === activeImage ? "border-[hsl(var(--primary))]" : "border-transparent"
                  }`}
                >
                  <img src={img.url} alt={`${item.title} ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <Card className="mt-6 hover:translate-y-0">
            <CardContent className="p-6 pt-6">
              <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">Description</h2>
              <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[hsl(var(--muted-foreground))]">
                {item.description}
              </p>
            </CardContent>
          </Card>

          {isAuthenticated && matches.length > 0 && (
            <div className="mt-8">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[hsl(var(--secondary))]" />
                <h2 className="text-[16px] font-semibold text-[hsl(var(--foreground))]">AI matches</h2>
                <Badge variant="ai">{matches.length}</Badge>
              </div>
              <div className="space-y-4">
                {matches.map((m) => (
                  <MatchCard key={m._id} match={m} to={`/matches/${m._id}`} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Details sidebar */}
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant={isLost ? "destructive" : "success"}>{isLost ? "LOST" : "FOUND"}</Badge>
            <Badge variant="outline">{item.category}</Badge>
            <ItemStatusBadge status={item.status} />
          </div>

          <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">{item.title}</h1>

          <Card className="mt-5 hover:translate-y-0">
            <CardContent className="grid gap-4 p-6 pt-6 sm:grid-cols-2">
              <DetailRow icon={MapPin} label="Location" value={item.location} />
              <DetailRow icon={Calendar} label={isLost ? "Lost on" : "Found on"} value={formatDate(item.date)} />
              <DetailRow icon={Building2} label="Building" value={item.building} />
              <DetailRow icon={Tag} label="Brand" value={item.brand} />
              <DetailRow icon={Palette} label="Colour" value={item.color} />
              <DetailRow icon={Shapes} label="Shape" value={item.shape} />
              <DetailRow icon={StickyNote} label="Distinguishing marks" value={item.distinguishingMarks} />
              <DetailRow icon={Phone} label="Contact" value={item.contactInfo} />
            </CardContent>
          </Card>

          {attrs && (attrs.brand || attrs.color || attrs.shape || attrs.material || attrs.special_marks) && (
            <Card className="mt-5 border-[hsl(var(--secondary))/0.25] bg-[hsl(var(--secondary))/0.04] hover:translate-y-0">
              <CardContent className="p-6 pt-6">
                <div className="mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[hsl(var(--secondary))]" />
                  <h2 className="text-[14px] font-semibold text-[hsl(var(--foreground))]">AI-extracted attributes</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[attrs.brand, attrs.color, attrs.material, attrs.shape, attrs.special_marks]
                    .filter(Boolean)
                    .map((v, i) => (
                      <Badge key={i} variant="ai">
                        {v}
                      </Badge>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Reporter */}
          {reporter && (
            <Card className="mt-5 hover:translate-y-0">
              <CardContent className="flex items-center gap-3 p-6 pt-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--primary))/0.12] text-[14px] font-semibold text-[hsl(var(--primary))]">
                  {initials(reporter.name)}
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                    Reported by
                  </p>
                  <p className="text-[14px] font-semibold text-[hsl(var(--foreground))]">{reporter.name}</p>
                  <p className="text-[12px] text-[hsl(var(--muted-foreground))]">
                    Reported {formatDateTime(item.createdAt)}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Claim / actions */}
          <div className="mt-6">
            {claimSuccess ? (
              <Card className="border-[hsl(var(--success))/0.3] bg-[hsl(var(--success))/0.06] hover:translate-y-0">
                <CardContent className="flex items-start gap-3 p-5 pt-5 text-[14px] text-[hsl(var(--success))]">
                  <Handshake className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>Your claim has been submitted. An admin will review it shortly.</span>
                </CardContent>
              </Card>
            ) : !isAuthenticated ? (
              <Card className="hover:translate-y-0">
                <CardContent className="p-6 pt-6 text-center">
                  <p className="text-[14px] text-[hsl(var(--muted-foreground))]">
                    Sign in to claim this item or see AI matches.
                  </p>
                  <Button asChild className="mt-4">
                    <Link to="/login">Sign in</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : isOwner ? (
              <Card className="hover:translate-y-0">
                <CardContent className="flex items-center gap-2.5 p-5 pt-5 text-[13px] text-[hsl(var(--muted-foreground))]">
                  <UserIcon className="h-4 w-4" /> This is your report.
                  <Link to="/my-reports" className="ml-auto font-medium text-[hsl(var(--primary))] hover:underline">
                    Manage
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <Button className="w-full" size="lg" onClick={() => setShowClaim((v) => !v)}>
                <Handshake className="h-4 w-4" /> {showClaim ? "Cancel" : "Claim this item"}
              </Button>
            )}

            {showClaim && !claimSuccess && (
              <form
                onSubmit={submitClaim}
                className="mt-4 rounded-card border border-border bg-card p-6 shadow-card"
              >
                {claimError && (
                  <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--destructive))]">
                    <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{claimError}</span>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="message">Why is this yours?</Label>
                  <Textarea
                    id="message"
                    placeholder="Describe unique details only the owner would know…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </div>
                <div className="mt-4 space-y-2">
                  <Label htmlFor="proof">Proof details (optional)</Label>
                  <Input
                    id="proof"
                    placeholder="Serial number, engraving, contents…"
                    value={proof}
                    onChange={(e) => setProof(e.target.value)}
                  />
                </div>
                <Button type="submit" className="mt-5 w-full" disabled={claimLoading}>
                  {claimLoading && <Spinner />}
                  {claimLoading ? "Submitting…" : "Submit claim"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
