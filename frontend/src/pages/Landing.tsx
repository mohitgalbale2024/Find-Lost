import { useEffect, useState } from "react";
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

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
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

function StatCard({ icon: Icon, value, label, loading }: { icon: typeof Users; value: number | string; label: string; loading: boolean }) {
  return (
    <Card className="hover:translate-y-0">
      <CardContent className="flex items-center gap-4 p-6 pt-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          {loading ? (
            <Skeleton className="h-7 w-16" />
          ) : (
            <p className="text-[24px] font-bold tabular-nums tracking-tight text-[hsl(var(--foreground))]">{value}</p>
          )}
          <p className="text-[13px] text-[hsl(var(--muted-foreground))]">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Landing() {
  const { stats, loading, error } = usePublicStats();

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-8rem] h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-[hsl(var(--primary))/0.10] blur-3xl" />
          <div className="absolute right-[8%] top-[6rem] h-72 w-72 rounded-full bg-[hsl(var(--secondary))/0.10] blur-3xl" />
        </div>

        <div className="container grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}>
              <Badge variant="ai" className="mb-5 gap-1.5 px-3 py-1.5">
                <Sparkles className="h-3.5 w-3.5" /> AI-powered item recovery
              </Badge>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={1}
              className="text-[40px] font-bold leading-[1.06] tracking-display text-[hsl(var(--foreground))] sm:text-[54px]"
            >
              Lost it on campus?
              <br />
              <span className="bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--secondary))] bg-clip-text text-transparent">
                Our AI finds it back.
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={2}
              className="mt-5 max-w-xl text-[16px] leading-relaxed text-[hsl(var(--muted-foreground))]"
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
                  <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" /> {t}
                </span>
              ))}
            </motion.div>
          </div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <div className="ai-card-gradient rounded-card p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white/90">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-[13px] font-semibold">Match found</span>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-bold text-white">92%</span>
              </div>

              <div className="mt-5 rounded-2xl bg-white/10 p-4 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white/20">
                    <img
                      src="https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=black%20leather%20wallet%20on%20a%20wooden%20desk%20top%20down%20photo&image_size=square"
                      alt="Lost wallet"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-white">Black leather wallet</p>
                    <p className="text-[11px] text-white/70">Lost · Central Library</p>
                  </div>
                </div>
                <div className="my-3 flex items-center gap-2 text-white/70">
                  <div className="h-px flex-1 bg-white/25" />
                  <Sparkles className="h-3.5 w-3.5" />
                  <div className="h-px flex-1 bg-white/25" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white/20">
                    <img
                      src="https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=dark%20brown%20billfold%20purse%20found%20on%20campus%20ground%20photo&image_size=square"
                      alt="Found wallet"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-white">Dark brown bill-fold purse</p>
                    <p className="text-[11px] text-white/70">Found · Library entrance</p>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-[12px] leading-relaxed text-white/80">
                Text 88% · Image 91% · Attributes: brand, colour, shape aligned.
              </p>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-border bg-card px-4 py-3 shadow-pop sm:block">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--success))/0.12] text-[hsl(var(--success))]">
                  <Trophy className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-bold text-[hsl(var(--foreground))]">
                    {loading ? "—" : `${stats?.recovered ?? 0} recovered`}
                  </p>
                  <p className="text-[11px] text-[hsl(var(--muted-foreground))]">items reunited</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live stats */}
      <section className="border-y border-border bg-[hsl(var(--muted))/0.3] py-14">
        <div className="container">
          {error ? (
            <EmptyState
              icon={TrendingUp}
              title="Live statistics unavailable"
              description="Statistics could not be loaded right now. Numbers shown reflect real database counts only."
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard icon={Users} value={stats?.users ?? 0} label="Members" loading={loading} />
              <StatCard icon={FileSearch} value={stats?.lostItems ?? 0} label="Lost reports" loading={loading} />
              <StatCard icon={PackageSearch} value={stats?.foundItems ?? 0} label="Found reports" loading={loading} />
              <StatCard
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
            <Badge variant="outline" className="mb-4">
              Under the hood
            </Badge>
            <h2 className="text-[32px] font-bold tracking-display text-[hsl(var(--foreground))] sm:text-[38px]">
              Real AI, not guesswork
            </h2>
            <p className="mt-3 text-[15px] text-[hsl(var(--muted-foreground))]">
              A Python FastAPI microservice runs the models; a MERN backend orchestrates matching and stores everything
              in MongoDB Atlas.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <motion.div
                key={title}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
              >
                <Card className="h-full hover:translate-y-0">
                  <CardContent className="p-6 pt-6">
                    <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--secondary))/0.10] text-[hsl(var(--secondary))]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">{title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">{body}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-[hsl(var(--muted))/0.3] py-20">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-4">
              How it works
            </Badge>
            <h2 className="text-[32px] font-bold tracking-display text-[hsl(var(--foreground))] sm:text-[38px]">
              From report to reunion
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <motion.div
                key={title}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
                className="relative"
              >
                <Card className="h-full hover:translate-y-0">
                  <CardContent className="p-6 pt-6">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-[28px] font-bold leading-none text-[hsl(var(--border))]">0{i + 1}</span>
                    </div>
                    <h3 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">{title}</h3>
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
              <Badge variant="outline" className="mb-4">
                <ImageIcon className="h-3.5 w-3.5" /> Catalogue
              </Badge>
              <h2 className="text-[32px] font-bold tracking-display text-[hsl(var(--foreground))] sm:text-[38px]">
                What people are reporting
              </h2>
            </div>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {stats.categoryDistribution.map((c) => (
                <Link
                  key={c.category}
                  to={`/found?category=${encodeURIComponent(c.category)}`}
                  className="rounded-full border border-border bg-card px-4 py-2.5 text-[13px] font-medium text-[hsl(var(--foreground))] shadow-soft transition-all hover:-translate-y-0.5 hover:border-[hsl(var(--primary))/0.4] hover:text-[hsl(var(--primary))]"
                >
                  {c.category}
                  <span className="ml-2 text-[hsl(var(--muted-foreground))]">{c.count}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20">
        <div className="container">
          <div className="relative overflow-hidden rounded-card border border-border bg-card px-8 py-14 text-center shadow-card">
            <div className="pointer-events-none absolute inset-0 -z-10">
              <div className="absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[hsl(var(--primary))/0.10] blur-3xl" />
            </div>
            <h2 className="text-[30px] font-bold tracking-display text-[hsl(var(--foreground))] sm:text-[36px]">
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
