import { useState, useEffect, useRef } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Switch } from "./ui/switch";

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profilePicture?: string;
  name: string;
  slogan?: string;
  bio: string;
  onSave: (name: string, slogan: string, bio: string, profilePicture: string) => void;
}

export function EditProfileDialog({
  open,
  onOpenChange,
  profilePicture = "",
  name,
  slogan = "",
  bio,
  onSave,
}: EditProfileDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newProfilePicture, setNewProfilePicture] = useState(profilePicture);
  const [newName, setNewName] = useState(name);
  const [newSlogan, setNewSlogan] = useState(slogan);
  const [newBio, setNewBio] = useState(bio);
  const [isPublic, setIsPublic] = useState(true);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";

  useEffect(() => {
    setNewProfilePicture(profilePicture);
    setNewName(name);
    setNewSlogan(slogan);
    setNewBio(bio);
  }, [profilePicture, name, slogan, bio]);

  useEffect(() => {
    const fetchPortfolioVisibility = async () => {
      if (!open || !backend) {
        return;
      }

      try {
        const token = getAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${backend.replace(/\/$/, "")}/api/portfolios/me`, {
          method: "GET",
          headers,
          credentials: "include",
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json().catch(() => ({}))) as {
          isPublic?: boolean;
          portfolio?: { isPublic?: boolean };
          data?: { isPublic?: boolean; portfolio?: { isPublic?: boolean } };
        };

        const visibility =
          payload.isPublic ??
          payload.portfolio?.isPublic ??
          payload.data?.isPublic ??
          payload.data?.portfolio?.isPublic;

        if (typeof visibility === "boolean") {
          setIsPublic(visibility);
        }
      } catch {
        // Keep local default if fetching visibility fails.
      }
    };

    void fetchPortfolioVisibility();
  }, [open, backend]);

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

  const uploadProfilePicture = async (file: File) => {
    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsUploadingPicture(true);
    try {
      const token = getAccessToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const formData = new FormData();
      formData.append("picture", file);

      const response = await fetch(`${backend.replace(/\/$/, "")}/api/users/me/picture`, {
        method: "POST",
        headers,
        credentials: "include",
        body: formData,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
        picture?: string;
        profilePicture?: string;
        url?: string;
        data?: {
          picture?: string;
          profilePicture?: string;
          url?: string;
        };
      };

      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Failed to upload picture");
      }

      const uploadedUrl =
        payload.picture ??
        payload.profilePicture ??
        payload.url ??
        payload.data?.picture ??
        payload.data?.profilePicture ??
        payload.data?.url ??
        URL.createObjectURL(file);

      setNewProfilePicture(uploadedUrl);
      toast.success("Profile picture uploaded");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to upload picture";
      toast.error(message);
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const handlePictureChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    await uploadProfilePicture(file);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (backend) {
      try {
        const token = getAccessToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${backend.replace(/\/$/, "")}/api/portfolios/me`, {
          method: "PATCH",
          headers,
          credentials: "include",
          body: JSON.stringify({ isPublic }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
          throw new Error(payload.message || payload.error || "Failed to save portfolio visibility");
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to save portfolio visibility";
        toast.error(message);
        return;
      }
    }

    onSave(newName, newSlogan, newBio, newProfilePicture);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-white/10">
        <DialogHeader>
          <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Edit Profile</DialogTitle>
          <DialogDescription>
            Update your artist profile information.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center gap-3">
            <Avatar className="size-20 border-2 border-white/10">
              {newProfilePicture ? <AvatarImage src={newProfilePicture} alt={newName || "Profile"} /> : null}
              <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white">
                {newName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2) || "U"}
              </AvatarFallback>
            </Avatar>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePictureChange}
            />
            <Button
              type="button"
              variant="outline"
              disabled={isUploadingPicture}
              onClick={() => fileInputRef.current?.click()}
              className="border-white/20 hover:bg-white/5"
            >
              <Upload className="size-4 mr-2" />
              {isUploadingPicture ? "Uploading..." : "Choose file"}
            </Button>
          </div>
          <div>
            <Label htmlFor="name" className="mb-2">Name</Label>
            <Input
              id="name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Your name"
              className="border-white/10 bg-input-background focus:border-primary"
              required
            />
          </div>
          <div>
            <Label htmlFor="slogan" className="mb-2">Slogan</Label>
            <Input
              id="slogan"
              value={newSlogan}
              onChange={(e) => setNewSlogan(e.target.value)}
              placeholder="Your professional slogan"
              className="border-white/10 bg-input-background focus:border-primary"
            />
          </div>
          <div>
            <Label htmlFor="bio" className="mb-2">Bio</Label>
            <Textarea
              id="bio"
              value={newBio}
              onChange={(e) => setNewBio(e.target.value)}
              placeholder="Tell us about yourself..."
              className="border-white/10 bg-input-background focus:border-primary"
              rows={4}
            />
          </div>
          <div className="rounded-lg border border-white/10 bg-card/30 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Portfolio visibility</p>
                <p className="font-semibold">{isPublic ? "Public" : "Private"}</p>
              </div>
              <Switch
                checked={isPublic}
                onCheckedChange={(checked) => setIsPublic(Boolean(checked))}
                aria-label="Toggle portfolio visibility"
              />
            </div>
          </div>
          <Button type="submit" className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90">
            Save Changes
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
