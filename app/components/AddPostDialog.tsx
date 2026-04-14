import { useEffect, useRef, useState } from "react";
import { ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

interface AddPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddPost: (artwork: {
    content: string;
    category: string;
    imageUrl: string;
  }) => void;
}

type MediaItem = {
  id: string;
  previewUrl: string;
  type: "image" | "video";
  uploadedUrl: string | null;
  status: "uploading" | "uploaded" | "failed";
};

export function AddPostDialog({ open, onOpenChange, onAddPost }: AddPostDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaItemsRef = useRef<MediaItem[]>([]);

  const [content, setContent] = useState("");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [showAllPreviews, setShowAllPreviews] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";

  useEffect(() => {
    mediaItemsRef.current = mediaItems;
  }, [mediaItems]);

  useEffect(() => {
    return () => {
      for (const item of mediaItemsRef.current) {
        if (item.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  const getAccessToken = () => {
    const rawAuth = localStorage.getItem(authKey);
    if (!rawAuth) {
      return null;
    }

    try {
      const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
      return parsed.token ?? parsed.accessToken ?? null;
    } catch {
      return null;
    }
  };

  const getHeaders = (json = false) => {
    const token = getAccessToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (json) {
      headers["Content-Type"] = "application/json";
    }
    return headers;
  };

  const uploadTempMedia = async (file: File) => {
    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return null;
    }

    try {
      const formData = new FormData();
      formData.append("media", file);

      const response = await fetch(`${backend.replace(/\/$/, "")}/api/posts/media/temp`, {
        method: "POST",
        headers: getHeaders(),
        credentials: "include",
        body: formData,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
        media?: string;
        url?: string;
        tempUrl?: string;
        file?: string;
        data?: {
          media?: string;
          url?: string;
          tempUrl?: string;
          file?: string;
        };
      };

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Failed to upload media");
      }

      const uploadedMedia =
        payload.media ??
        payload.url ??
        payload.tempUrl ??
        payload.file ??
        payload.data?.media ??
        payload.data?.url ??
        payload.data?.tempUrl ??
        payload.data?.file;

      if (!uploadedMedia) {
        throw new Error("Upload succeeded but no media URL was returned");
      }

      return uploadedMedia;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to upload media";
      toast.error(message);
      return null;
    }
  };

  const handleMediaSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    setIsUploading(true);

    for (const file of files) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const previewUrl = URL.createObjectURL(file);
      const type: "image" | "video" = file.type.startsWith("video/") ? "video" : "image";

      setMediaItems((prev) => [
        ...prev,
        {
          id,
          previewUrl,
          type,
          uploadedUrl: null,
          status: "uploading",
        },
      ]);

      const uploadedUrl = await uploadTempMedia(file);
      setMediaItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                uploadedUrl,
                status: uploadedUrl ? "uploaded" : "failed",
              }
            : item,
        ),
      );
    }

    setIsUploading(false);
    e.target.value = "";
  };

  const resetForm = () => {
    for (const item of mediaItemsRef.current) {
      if (item.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(item.previewUrl);
      }
    }

    setContent("");
    setMediaItems([]);
    setShowAllPreviews(false);
    setIsUploading(false);
    setIsSubmitting(false);
  };

  const removeMediaItem = (id: string) => {
    setMediaItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const uploadedMedia = mediaItems
      .map((item) => item.uploadedUrl)
      .filter((url): url is string => Boolean(url));

    if (uploadedMedia.length === 0) {
      toast.error("Please upload media first");
      return;
    }

    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${backend.replace(/\/$/, "")}/api/posts/`, {
        method: "POST",
        headers: getHeaders(true),
        credentials: "include",
        body: JSON.stringify({
          content: content.trim() || "",
          media: uploadedMedia,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Failed to create post");
      }

      onAddPost({
        content: content.trim() || "",
        category: "Other",
        imageUrl: uploadedMedia[0],
      });

      toast.success("Case posted");
      resetForm();
      onOpenChange(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create post";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const uploadedCount = mediaItems.filter((item) => item.status === "uploaded").length;
  const collapsedItems = mediaItems.length > 5 ? mediaItems.slice(0, 4) : mediaItems.slice(0, 5);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) {
          resetForm();
        }
      }}
    >
      <DialogContent
        className={`border-white/10 ${showAllPreviews ? "max-w-4xl max-h-[90vh] overflow-y-auto" : "max-w-lg"}`}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Add a new case
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <Textarea
              id="case-description"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start your case description here..."
              className="border-white/10 bg-input-background focus:border-primary"
              rows={4}
            />
          </div>

          <div className="rounded-lg border border-white/10 bg-card/30 p-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={handleMediaSelect}
            />
            <Button
              type="button"
              variant="outline"
              className="size-12 border-white/20 hover:bg-white/5 p-0"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isSubmitting}
              aria-label="Upload media"
            >
              <ImageIcon className="size-5" />
            </Button>

            <p className="mt-2 text-xs text-muted-foreground">
              {uploadedCount > 0 ? `${uploadedCount} media uploaded` : "No media uploaded yet"}
            </p>

            {mediaItems.length > 0 ? (
              <div className={`mt-3 grid gap-3 ${showAllPreviews ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-5"}`}>
                {(showAllPreviews ? mediaItems : collapsedItems).map((item) => (
                  <div key={item.id} className="relative overflow-hidden rounded-md border border-white/10 bg-black/40">
                    {item.type === "image" ? (
                      <img src={item.previewUrl} alt="Uploaded preview" className="h-24 w-full object-cover" />
                    ) : (
                      <video src={item.previewUrl} className="h-24 w-full object-cover" preload="metadata" />
                    )}
                    <button
                      type="button"
                      onClick={() => removeMediaItem(item.id)}
                      className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white hover:bg-black/80"
                      aria-label="Delete media"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}

                {!showAllPreviews && mediaItems.length > 5 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllPreviews(true)}
                    className="flex h-24 items-center justify-center rounded-md border border-dashed border-white/20 bg-card/40 text-xs font-medium text-muted-foreground hover:bg-card/60"
                  >
                    View more
                  </button>
                ) : null}
              </div>
            ) : null}

            {showAllPreviews && mediaItems.length > 5 ? (
              <div className="mt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllPreviews(false)}
                  className="border-white/20 hover:bg-white/5"
                >
                  Show less
                </Button>
              </div>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={
              isSubmitting ||
              isUploading ||
              mediaItems.every((item) => item.status !== "uploaded")
            }
            className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90"
          >
            {isSubmitting ? "Posting..." : "Submit case"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
