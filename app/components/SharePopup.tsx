import { useMemo } from "react";
import { Facebook, Link2, Linkedin, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface SharePopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SharePopup({ open, onOpenChange }: SharePopupProps) {
  const shareUrl = useMemo(() => {
    const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";
    const storageKey = import.meta.env.STORAGE_KEY || "ClinAxion-data";
    const rawAuth = localStorage.getItem(authKey);
    let username = "";

    if (rawAuth) {
      try {
        const parsed = JSON.parse(rawAuth) as { userId?: string; userName?: string };
        const userId = parsed.userId ?? "";
        const profileRaw = userId ? localStorage.getItem(`${storageKey}-${userId}`) : null;
        if (profileRaw) {
          const profile = JSON.parse(profileRaw) as { user?: { username?: string } };
          username = profile.user?.username ?? "";
        }
        if (!username) {
          username = parsed.userName ?? "";
        }
      } catch {
        username = "";
      }
    }

    const safeUsername = (username || "user").trim();
    return `${window.location.origin}/profiles/u/${encodeURIComponent(safeUsername)}`;
  }, []);

  const openShareWindow = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border-white/10 bg-card/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="size-4" />
            Share
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <Input readOnly value={shareUrl} className="border-white/10 bg-input-background" />
          <Button type="button" onClick={handleCopy}>
            Copy
          </Button>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            aria-label="Share on Facebook"
            className="size-11 rounded-lg border border-white/10 bg-input-background hover:bg-white/5 flex items-center justify-center transition-colors"
            onClick={() => openShareWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`)}
          >
            <Facebook className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Share on LinkedIn"
            className="size-11 rounded-lg border border-white/10 bg-input-background hover:bg-white/5 flex items-center justify-center transition-colors"
            onClick={() => openShareWindow(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`)}
          >
            <Linkedin className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Share on WhatsApp"
            className="size-11 rounded-lg border border-white/10 bg-input-background hover:bg-white/5 flex items-center justify-center transition-colors"
            onClick={() => openShareWindow(`https://wa.me/?text=${encodeURIComponent(shareUrl)}`)}
          >
            <MessageCircle className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Share by Email"
            className="size-11 rounded-lg border border-white/10 bg-input-background hover:bg-white/5 flex items-center justify-center transition-colors"
            onClick={() => {
              window.location.href = `mailto:?subject=${encodeURIComponent("Check this profile")}&body=${encodeURIComponent(shareUrl)}`;
            }}
          >
            <Mail className="size-5" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
