"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

type Photo = {
  id: string;
  storage_path: string;
  caption: string | null;
  position: number;
  publicUrl: string;
};

type Props = {
  startupId: string;
  initial: Photo[];
};

const MAX_PHOTOS = 6;
const BUCKET = "startup-photos";

export function PhotoGalleryEditor({ startupId, initial }: Props) {
  const supabase = React.useMemo(() => createSupabaseBrowserClient(), []);
  const [photos, setPhotos] = React.useState<Photo[]>(initial);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setError(null);
    if (photos.length >= MAX_PHOTOS) {
      setError(`Max ${MAX_PHOTOS} photos.`);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Only images allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Max file size 5MB.");
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const path = `${startupId}/${filename}`;

      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (upErr) throw upErr;

      const {
        data: { publicUrl },
      } = supabase.storage.from(BUCKET).getPublicUrl(path);

      const { data: row, error: rowErr } = await supabase
        .from("startup_photos")
        .insert({
          startup_id: startupId,
          storage_path: path,
          position: photos.length,
        })
        .select()
        .single();
      if (rowErr) throw rowErr;

      setPhotos((prev) => [
        ...prev,
        {
          id: row.id as string,
          storage_path: path,
          caption: null,
          position: photos.length,
          publicUrl,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async (photo: Photo) => {
    setError(null);
    const previous = photos;
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));

    const { error: delRowErr } = await supabase
      .from("startup_photos")
      .delete()
      .eq("id", photo.id);
    if (delRowErr) {
      setPhotos(previous);
      setError(delRowErr.message);
      return;
    }
    await supabase.storage.from(BUCKET).remove([photo.storage_path]);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {photos.map((p) => (
          <div
            key={p.id}
            className="group relative aspect-square rounded-md overflow-hidden border border-border bg-background-alt"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.publicUrl}
              alt={p.caption ?? ""}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => remove(p)}
              className="absolute top-1.5 right-1.5 h-7 w-7 inline-flex items-center justify-center rounded-md bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Remove photo"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {photos.length < MAX_PHOTOS && (
          <label
            className={cn(
              "aspect-square rounded-md border-2 border-dashed border-border flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-primary/40 hover:bg-background-alt transition-colors",
              uploading && "pointer-events-none opacity-60"
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
              }}
              disabled={uploading}
            />
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <ImagePlus className="h-5 w-5 text-foreground-muted" />
            )}
            <span className="text-[11px] text-foreground-muted">
              {uploading ? "Uploading…" : "Add photo"}
            </span>
          </label>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
      <p className="text-[11px] text-foreground-muted">
        {photos.length}/{MAX_PHOTOS} · PNG/JPG/WebP/GIF, max 5MB each.
      </p>
    </div>
  );
}
