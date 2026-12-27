import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner, PageLoader } from "@/components/ui/spinner";
import { ImageUploader } from "@/components/common/ImageUploader";
import { CATEGORIES, createItem, getItem, updateItem } from "@/services/itemService";
import { toInputDate } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { ItemType } from "@/types";

interface FormState {
  title: string;
  description: string;
  category: string;
  brand: string;
  color: string;
  shape: string;
  distinguishingMarks: string;
  location: string;
  building: string;
  date: string;
  contactInfo: string;
}

const EMPTY: FormState = {
  title: "",
  description: "",
  category: "",
  brand: "",
  color: "",
  shape: "",
  distinguishingMarks: "",
  location: "",
  building: "",
  date: toInputDate(new Date()),
  contactInfo: "",
};

export function ReportItem({ type, editId }: { type: ItemType; editId?: string }) {
  const navigate = useNavigate();
  const isEdit = Boolean(editId);
  const isLost = type === "lost";

  const [form, setForm] = useState<FormState>(EMPTY);
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [prefilling, setPrefilling] = useState(isEdit);

  // Prefill when editing an existing report.
  useEffect(() => {
    if (!editId) return;
    let active = true;
    setPrefilling(true);
    getItem(editId)
      .then((item) => {
        if (!active) return;
        setForm({
          title: item.title,
          description: item.description,
          category: item.category,
          brand: item.brand ?? "",
          color: item.color ?? "",
          shape: item.shape ?? "",
          distinguishingMarks: item.distinguishingMarks ?? "",
          location: item.location,
          building: item.building ?? "",
          date: toInputDate(item.date),
          contactInfo: item.contactInfo ?? "",
        });
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : "Could not load this report."))
      .finally(() => active && setPrefilling(false));
    return () => {
      active = false;
    };
  }, [editId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.category) {
      setError("Please choose a category.");
      return;
    }
    setLoading(true);
    try {
      const item = isEdit && editId
        ? await updateItem(editId, { ...form, images: images.length ? images : undefined })
        : await createItem(type, { ...form, images: images.length ? images : undefined });
      navigate(`/items/${item._id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit your report.");
    } finally {
      setLoading(false);
    }
  };

  if (prefilling) return <PageLoader label="Loading report" />;

  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-5 -ml-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="mb-7">
        <h1 className="text-[24px] font-semibold tracking-display text-[hsl(var(--foreground))]">
          {isEdit ? "Edit your report" : `Report a ${type} item`}
        </h1>
        <p className="mt-1.5 text-[14px] text-[hsl(var(--muted-foreground))]">
          {isEdit
            ? "Update the details. Saving re-runs AI attribute extraction and matching."
            : "The more detail you add, the better the AI matching. Photos dramatically improve accuracy."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr] lg:items-start">
        <div className="space-y-6">
          <Card className="hover:translate-y-0">
            <CardContent className="space-y-5 p-6 pt-6">
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[hsl(var(--destructive))/0.25] bg-[hsl(var(--destructive))/0.07] px-3.5 py-3 text-[13px] text-[hsl(var(--destructive))]">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  placeholder={isLost ? "e.g. Black leather wallet" : "e.g. Blue water bottle found"}
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  required
                  maxLength={120}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the item in detail — brand, colour, size, contents, any unique marks…"
                  className="min-h-[120px]"
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Category *</Label>
                  <Select value={form.category} onValueChange={(v) => set("category", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">{isLost ? "Date lost *" : "Date found *"}</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    max={toInputDate(new Date())}
                    onChange={(e) => set("date", e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="brand">Brand</Label>
                  <Input id="brand" placeholder="Apple, Wildcraft…" value={form.brand} onChange={(e) => set("brand", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="color">Colour</Label>
                  <Input id="color" placeholder="Black, navy…" value={form.color} onChange={(e) => set("color", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shape">Shape</Label>
                  <Input id="shape" placeholder="Rectangular…" value={form.shape} onChange={(e) => set("shape", e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="marks">Distinguishing marks</Label>
                <Input
                  id="marks"
                  placeholder="Scratches, stickers, engravings…"
                  value={form.distinguishingMarks}
                  onChange={(e) => set("distinguishingMarks", e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="hover:translate-y-0">
            <CardContent className="p-6 pt-6">
              <h2 className="mb-4 text-[15px] font-semibold text-[hsl(var(--foreground))]">
                Photos <span className="font-normal text-[hsl(var(--muted-foreground))]">(recommended)</span>
              </h2>
              <ImageUploader value={images} onChange={setImages} max={5} />
            </CardContent>
          </Card>
        </div>

        <Card className="hover:translate-y-0">
          <CardContent className="space-y-5 p-6 pt-6">
            <h2 className="text-[15px] font-semibold text-[hsl(var(--foreground))]">
              {isLost ? "Where and how" : "Where you found it"}
            </h2>
            <div className="space-y-2">
              <Label htmlFor="location">{isLost ? "Location lost *" : "Location found *"}</Label>
              <Input
                id="location"
                placeholder="Central Library, 2nd floor"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="building">Building / Block</Label>
              <Input id="building" placeholder="Block C" value={form.building} onChange={(e) => set("building", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact">Contact info</Label>
              <Input
                id="contact"
                placeholder="Phone or email for follow-up"
                value={form.contactInfo}
                onChange={(e) => set("contactInfo", e.target.value)}
              />
            </div>

            <div className="rounded-xl bg-[hsl(var(--primary))/0.06] p-4 text-[12px] leading-relaxed text-[hsl(var(--muted-foreground))]">
              <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-[hsl(var(--primary))]">
                <CheckCircle2 className="h-3.5 w-3.5" /> What happens next
              </p>
              {isEdit
                ? "Saving updates the report and re-runs extraction, embeddings and matching in the background."
                : "Once submitted, Gemini extracts attributes and text + image embeddings are generated, then the item is matched against the catalogue automatically."}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Spinner />}
              {loading ? "Saving…" : isEdit ? "Save changes" : `Submit ${type} report`}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
