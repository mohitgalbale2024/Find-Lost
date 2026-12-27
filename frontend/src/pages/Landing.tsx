import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Sparkles,
  Search,
  ShieldCheck,
  Camera,
  Brain,
  BellRing,
  ArrowRight,
  PackageSearch,
  Users,
  Trophy,
  TrendingUp,
  ImageIcon,
  FileSearch,
  Handshake,
  CheckCircle2,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import * as adminService from "@/services/adminService";
import type { PublicStats } from "@/types";

const FEATURES = [
  {
    icon: Brain,
    title: "Semantic text matching",
    body: "Sentence-Transformer embeddings (all-MiniLM-L6-v2) understand meaning — “dark leather wallet” matches “black bill-fold purse”.",
  },
  {
    icon: Camera,
    title: "Visual similarity (CLIP)",
    body: "Every image is embedded with CLIP and compared visually, so descriptions alone never decide a match.",
  },
  {
    icon: Sparkles,
    title: "Gemini attribute extraction",
    body: "Gemini reads photos and free text to pull brand, colour, shape and distinguishing marks automatically.",
  },
  {
    icon: FileSearch,
    title: "Hybrid explainable scoring",
    body: "Text, image and attribute signals are blended with signed weights — every score ships with a human-readable reason.",
  },
  {
    icon: BellRing,
    title: "Instant notifications",
    body: "The moment a strong match is found, both reporters are alerted and can review the evidence side-by-side.",
  },
  {
    icon: ShieldCheck,
    title: "Verified claims & admin review",
    body: "Claims carry proof details and flow through an approval workflow, so the right item reaches the right owner.",
  },
];

const STEPS = [
  { icon: FileSearch, title: "Report the item", body: "Describe it, add photos and where/when it was lost or found." },
  { icon: Sparkles, title: "AI understands it", body: "Attributes are extracted and text + image embeddings are generated." },
  { icon: Search, title: "Atlas Vector Search", body: "The item is compared against the whole catalogue in both modalities." },
  { icon: Handshake, title: "Review & reclaim", body: "Strong matches surface with a score and reason to verify and claim." },
];

const HERO_SIGNALS = [
  { label: "Text", value: 88 },
  { label: "Image", value: 91 },
  { label: "Attributes", value: 95 },
];

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

function usePublicStats() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getPublicStats()
      .then((data) => active && setStats(data))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return { stats, loading, error };
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[12px] font-medium text-[hsl(var(--muted-foreground))]">
      <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--primary))]" />
      {children}
    </span>
  );
}

function StatTile({
  icon: Icon,
  value,
  label,
  loading,
}: {
  icon: typeof Users;
  value: number | string;
  label: string;
  loading: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3.5 p-5 pt-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[hsl(var(--muted))] text-[hsl(var(--foreground))]">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          {loading ? (
            <Skeleton className="h-6 w-14" />
          ) : (
            <p className="text-[22px] font-semibold leading-tight tabular-nums tracking-tight text-[hsl(var(--foreground))]">
              {value}
            </p>
          )}
          <p className="mt-0.5 truncate text-[12.5px] text-[hsl(var(--muted-foreground))]">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function HeroMatchCard({ recovered, loading }: { recovered: number; loading: boolean }) {
  return (
    <div className="relative">
      <div className="rounded-card border border-border bg-card p-5 shadow-pop">
        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold text-[hsl(var(--foreground))]">Top match</span>
          </div>
          <span className="rounded-[6px] bg-[hsl(var(--primary))/0.10] px-2 py-0.5 text-[12px] font-bold tabular-nums text-[hsl(var(--primary))]">
            92%
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3 rounded-[10px] border border-border bg-[hsl(var(--muted))/0.4] p-2.5">
            <img
              src="https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=black%20leather%20wallet%20on%20a%20wooden%20desk%20top%20down%20photo&image_size=square"
              alt="Lost wallet"
              className="h-12 w-12 shrink-0 rounded-[8px] object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[hsl(var(--foreground))]">Black leather wallet</p>
              <p className="truncate text-[11.5px] text-[hsl(var(--muted-foreground))]">Lost · Central Library</p>
            </div>
            <Badge variant="warning">Lost</Badge>
          </div>

          <div className="flex items-center gap-2 text-[hsl(var(--muted-foreground))]">
            <span className="h-px flex-1 bg-border" />
            <span className="inline-flex items-center gap-1 text-[11px] font-medium">
              <Link2 className="h-3 w-3" /> Matched
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="flex items-center gap-3 rounded-[10px] border border-border bg-[hsl(var(--muted))/0.4] p-2.5">
            <img
              src="https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=dark%20brown%20billfold%20purse%20found%20on%20campus%20ground%20photo&image_size=square"
              alt="Found wallet"
              className="h-12 w-12 shrink-0 rounded-[8px] object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[hsl(var(--foreground))]">Dark brown bill-fold purse</p>
              <p className="truncate text-[11.5px] text-[hsl(var(--muted-foreground))]">Found · Library entrance</p>
            </div>
            <Badge variant="success">Found</Badge>
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-border pt-3.5">
          {HERO_SIGNALS.map(({ label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="w-16 text-[11.5px] text-[hsl(var(--muted-foreground))]">{label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                <span className="block h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${value}%` }} />
              </span>
              <span className="w-7 text-right text-[11.5px] font-semibold tabular-nums text-[hsl(var(--foreground))]">
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -bottom-5 -left-4 hidden rounded-card border border-border bg-card px-4 py-3 shadow-pop sm:block">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[hsl(var(--success))/0.12] text-[hsl(var(--success))]">
            <Trophy className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold tabular-nums text-[hsl(var(--foreground))]">
              {loading ? "—" : `${recovered} recovered`}
            </p>
            <p className="text-[11px] text-[hsl(var(--muted-foreground))]">items reunited</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { stats, loading, error } = usePublicStats();

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section>
        <div className="container grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}>
              <Eyebrow>AI-powered item recovery</Eyebrow>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={1}
              className="mt-5 text-[38px] font-semibold leading-[1.08] tracking-display text-[hsl(var(--foreground))] sm:text-[52px]"
            >
              Lost it on campus?
              <br />
              <span className="text-[hsl(var(--primary))]">Our AI finds it back.</span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={2}
              className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-[hsl(var(--muted-foreground))]"
            >
              Find Lost AI pairs lost and found reports using semantic text search, CLIP visual similarity and
              Gemini-extracted attributes — then ranks every candidate with an explainable confidence score.
            </motion.p>

            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/report/lost">
                  Report a lost item <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/found">
                  <Search className="h-4 w-4" /> Browse found items
                </Link>
              </Button>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={4}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[hsl(var(--muted-foreground))]"
            >
              {["Explainable AI scores", "Vector-powered search", "Verified claim workflow"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[hsl(var(--primary))]" /> {t}
                </span>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <HeroMatchCard recovered={stats?.recovered ?? 0} loading={loading} />
          </motion.div>
        </div>
      </section>

      {/* Live stats */}
      <section className="border-y border-border bg-[hsl(var(--muted))/0.4] py-12">
        <div className="container">
          {error ? (
            <EmptyState
              icon={TrendingUp}
              title="Live statistics unavailable"
              description="Statistics could not be loaded right now. Numbers shown reflect real database counts only."
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile icon={Users} value={stats?.users ?? 0} label="Members" loading={loading} />
              <StatTile icon={FileSearch} value={stats?.lostItems ?? 0} label="Lost reports" loading={loading} />
              <StatTile icon={PackageSearch} value={stats?.foundItems ?? 0} label="Found reports" loading={loading} />
              <StatTile
                icon={Trophy}
                value={loading ? "—" : `${stats?.recoveryRate ?? 0}%`}
                label="Recovery rate"
                loading={loading}
              />
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline">Under the hood</Badge>
            <h2 className="mt-4 text-[30px] font-semibold tracking-display text-[hsl(var(--foreground))] sm:text-[34px]">
              Real AI, not guesswork
            </h2>
            <p className="mt-3 text-[15px] text-[hsl(var(--muted-foreground))]">
              A Python FastAPI microservice runs the models; a MERN backend orchestrates matching and stores everything
              in MongoDB Atlas.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <motion.div
                key={title}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
              >
                <Card className="h-full transition-colors hover:border-[hsl(var(--foreground))/0.14]">
                  <CardContent className="p-6 pt-6">
                    <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-[10px] bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <h3 className="text-[14.5px] font-semibold text-[hsl(var(--foreground))]">{title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">{body}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-[hsl(var(--muted))/0.4] py-20">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline">How it works</Badge>
            <h2 className="mt-4 text-[30px] font-semibold tracking-display text-[hsl(var(--foreground))] sm:text-[34px]">
              From report to reunion
            </h2>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <motion.div
                key={title}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
              >
                <Card className="h-full">
                  <CardContent className="p-6 pt-6">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="text-[22px] font-semibold leading-none tabular-nums text-[hsl(var(--border))]">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="text-[14.5px] font-semibold text-[hsl(var(--foreground))]">{title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">{body}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {!loading && !error && stats && stats.categoryDistribution.length > 0 && (
        <section className="py-20">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline">
                <ImageIcon className="h-3.5 w-3.5" /> Catalogue
              </Badge>
              <h2 className="mt-4 text-[30px] font-semibold tracking-display text-[hsl(var(--foreground))] sm:text-[34px]">
                What people are reporting
              </h2>
            </div>
            <div className="mt-10 flex flex-wrap justify-center gap-2.5">
              {stats.categoryDistribution.map((c) => (
                <Link
                  key={c.category}
                  to={`/found?category=${encodeURIComponent(c.category)}`}
                  className="rounded-full border border-border bg-card px-4 py-2 text-[13px] font-medium text-[hsl(var(--foreground))] shadow-soft transition-colors hover:border-[hsl(var(--foreground))/0.2]"
                >
                  {c.category}
                  <span className="ml-2 tabular-nums text-[hsl(var(--muted-foreground))]">{c.count}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20">
        <div className="container">
          <div className="rounded-card border border-border bg-card px-8 py-14 text-center shadow-card">
            <h2 className="text-[28px] font-semibold tracking-display text-[hsl(var(--foreground))] sm:text-[32px]">
              Reunite your next lost item
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-[hsl(var(--muted-foreground))]">
              Create an account, file a report in under a minute, and let the matching engine do the searching.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link to="/register">
                  Create free account <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/how-it-works">See how it works</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
