import { useEffect, useRef, useState } from "react";
import { ImageIcon, RefreshCw, FileText } from "lucide-react";

/**
 * @param {{
 *   mediaType: string,
 *   mediaUrl: string,
 *   textContent?: string,
 *   imageRef: React.MutableRefObject<HTMLImageElement|null>,
 *   onImageLoad?: (dims: {w:number,h:number}) => void
 * }} props
 */
export function MediaViewer({ mediaType, mediaUrl, textContent, imageRef, onImageLoad }) {
  const [status, setStatus] = useState("loading"); // loading | loaded | error

  useEffect(() => {
    setStatus("loading");
  }, [mediaUrl]);

  if (mediaType === "text") {
    return (
      <div className="h-full overflow-y-auto rounded-xl border border-white/10 bg-zinc-950 p-5">
        <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap font-mono">
          {textContent ?? mediaUrl ?? "No text content."}
        </p>
      </div>
    );
  }

  // image (default)
  return (
    <div className="relative h-full flex items-center justify-center rounded-xl border border-white/10 bg-zinc-950 overflow-hidden">
      {/* skeleton */}
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-muted-foreground/40 animate-pulse">
            <ImageIcon className="size-12" />
            <span className="text-xs">Loading image…</span>
          </div>
        </div>
      )}

      {/* error */}
      {status === "error" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-muted-foreground/50">
            <ImageIcon className="size-12" />
            <p className="text-sm">Failed to load image</p>
            <button
              type="button"
              onClick={() => setStatus("loading")}
              className="flex items-center gap-1.5 text-xs text-primary hover:opacity-80 transition-opacity"
            >
              <RefreshCw className="size-3" /> Retry
            </button>
          </div>
        </div>
      )}

      {/* image */}
      {mediaUrl && (
        <img
          ref={imageRef}
          src={mediaUrl}
          alt="Task media"
          className={`max-h-[60vh] max-w-full object-contain transition-opacity duration-200 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
          onLoad={(e) => {
            setStatus("loaded");
            if (onImageLoad) {
              const el = e.currentTarget;
              onImageLoad({ w: el.naturalWidth, h: el.naturalHeight });
            }
          }}
          onError={() => setStatus("error")}
        />
      )}
    </div>
  );
}
