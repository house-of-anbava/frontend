"use client";

import { useRef, useState } from "react";
import { Button } from "@/ui/primitives/Button";

interface FileUploadProps {
  /** Called with the uploaded file. Must return the public URL. */
  onUpload: (file: File) => Promise<string>;
  onUploadComplete: (publicUrl: string) => void;
  accept?: string;
  maxSizeMb?: number;
  className?: string;
}

export function FileUpload({
  onUpload,
  onUploadComplete,
  accept = "image/*",
  maxSizeMb = 5,
  className,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`File must be under ${maxSizeMb}MB`);
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const publicUrl = await onUpload(file);
      onUploadComplete(publicUrl);
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="sr-only"
        aria-hidden
      />
      <Button
        type="button"
        variant="outline"
        loading={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? "Uploading…" : "Choose file"}
      </Button>
      {error && <p className="text-destructive mt-1 text-xs">{error}</p>}
    </div>
  );
}
