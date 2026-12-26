import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, X, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

/** Unified image input: drag-and-drop + clipboard paste + file browse. */
export function ImageUploader({
  value,
  onChange,
  max = 5,
  className,
}: {
  value: File[];
  onChange: (files: File[]) => void;
  max?: number;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const urls = value.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [value]);

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const images = Array.from(incoming).filter((f) => f.type.startsWith("image/"));
      if (!images.length) return;
      const merged = [...value, ...images].slice(0, max);
      onChange(merged);
    },
    [value, max, onChange]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length) {
        e.preventDefault();
        addFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-input border-2 border-dashed px-6 py-8 text-center transition-colors",
          dragging
            ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))/0.05]"
            : "border-border bg-[hsl(var(--muted))/0.35] hover:border-[hsl(var(--primary))/0.5]"
        )}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--primary))/0.10] text-[hsl(var(--primary))]">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-[14px] font-medium text-[hsl(var(--foreground))]">
          Drop images, paste, or <span className="text-[hsl(var(--primary))]">browse</span>
        </p>
        <p className="text-[12px] text-[hsl(var(--muted-foreground))]">
          Up to {max} images · PNG, JPG, WEBP
        </p>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {previews.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {previews.map((src, i) => (
            <div key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-border">
              <img src={src} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(i)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {previews.length < max && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-border text-[hsl(var(--muted-foreground))] transition-colors hover:border-[hsl(var(--primary))/0.5] hover:text-[hsl(var(--primary))]"
            >
              <ImagePlus className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
