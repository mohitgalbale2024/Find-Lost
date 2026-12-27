import { Link } from "react-router-dom";
import {
  Sparkles,
  FileSearch,
  Brain,
  Camera,
  Search,
  Handshake,
  ShieldCheck,
  ArrowRight,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const PIPELINE = [
  {
    icon: FileSearch,
    title: "1 · Report submitted",
    body: "The Express API validates the report, uploads images to Cloudinary and stores the item in MongoDB Atlas.",
  },
  {
    icon: Brain,
    title: "2 · Attribute extraction",
    body: "Gemini vision reads the photo and free text to extract category, brand, colour, shape and distinguishing marks.",
  },
  {
    icon: Camera,
    title: "3 · Dual embeddings",
    body: "Sentence-Transformers embed the description text; CLIP embeds every image. Both are stored for vector search.",
  },
  {
    icon: Search,
    title: "4 · Atlas Vector Search",
    body: "The new item is queried against every candidate in both the text and image vector indexes.",
  },
  {
    icon: Sparkles,
    title: "5 · Hybrid ranking",
    body: "A FastAPI scorer blends text, image and attribute signals (with category gating) into one explainable score.",
  },
  {
    icon: Handshake,
    title: "6 · Match & claim",
    body: "Strong matches notify both parties. Claims include proof details and go through admin approval to keep recovery fair.",
  },
];

export default function HowItWorks() {
  return (
    <div className="container py-16 sm:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <Badge variant="outline">
          <Workflow className="h-3.5 w-3.5" /> The pipeline
        </Badge>
        <h1 className="mt-4 text-[32px] font-semibold tracking-display text-[hsl(var(--foreground))] sm:text-[40px]">
          How Find Lost AI recovers items
        </h1>
        <p className="mt-4 text-[15.5px] leading-relaxed text-[hsl(var(--muted-foreground))]">
          Every report flows through a six-stage AI pipeline. Nothing is faked: scores come from real embeddings and a
          deterministic hybrid scorer, and every number you see is read straight from the database.
        </p>
      </div>

      <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-2">
        {PIPELINE.map(({ icon: Icon, title, body }) => (
          <Card key={title} className="h-full transition-colors hover:border-[hsl(var(--foreground))/0.14]">
            <CardContent className="flex gap-4 p-6 pt-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h3 className="text-[14.5px] font-semibold text-[hsl(var(--foreground))]">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">{body}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mx-auto mt-14 max-w-4xl">
        <Card className="border-[hsl(var(--primary))/0.22] bg-[hsl(var(--primary))/0.04]">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[hsl(var(--success))/0.12] text-[hsl(var(--success))]">
                <ShieldCheck className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h3 className="text-[14.5px] font-semibold text-[hsl(var(--foreground))]">Privacy & fairness by design</h3>
                <p className="mt-1 text-[13px] text-[hsl(var(--muted-foreground))]">
                  JWT auth, role-based admin review, rate-limited AI endpoints, and internal-only model access.
                </p>
              </div>
            </div>
            <Button asChild>
              <Link to="/register">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
