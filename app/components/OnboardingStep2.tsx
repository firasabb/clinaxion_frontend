import { useEffect, useRef, useState } from "react";
import { ArrowRight, Upload, User } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { toast } from "sonner";

interface OnboardingStep2Props {
  emailInitialValue?: string;
  isEmailLocked?: boolean;
  onNext: (data: {
    name: string;
    title: string;
    bio: string;
    city: string;
    state: string;
    country: string;
    email: string;
    username: string;
    birthday: string;
  }) => void;
}

export function OnboardingStep2({ onNext, emailInitialValue = "", isEmailLocked = false }: OnboardingStep2Props) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [country, setCountry] = useState("");
  const [email, setEmail] = useState(emailInitialValue);
  const [username, setUsername] = useState("");
  const [birthday, setBirthday] = useState("");
  const [isValidatingUsername, setIsValidatingUsername] = useState(false);
  const [isUsernameAvailable, setIsUsernameAvailable] = useState<boolean | null>(null);
  const [usernameValidationMessage, setUsernameValidationMessage] = useState("");
  const [countries, setCountries] = useState<string[]>([]);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [isLoadingCountries, setIsLoadingCountries] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";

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

  const buildAuthHeaders = () => {
    const token = getAccessToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  useEffect(() => {
    setEmail(emailInitialValue);
  }, [emailInitialValue]);

  useEffect(() => {
    const candidate = username.trim();
    if (!candidate) {
      setIsUsernameAvailable(null);
      setUsernameValidationMessage("");
      setIsValidatingUsername(false);
      return;
    }

    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(candidate)) {
      setIsUsernameAvailable(false);
      setUsernameValidationMessage("Use 3-30 characters (letters, numbers, underscore, dot).");
      setIsValidatingUsername(false);
      return;
    }

    if (!backend) {
      setIsUsernameAvailable(null);
      setUsernameValidationMessage("");
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsValidatingUsername(true);
      try {
        const base = backend.replace(/\/$/, "");
        const headers = {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        };

        const candidates = [
          async () =>
            fetch(`${base}/api/users/validate-username?username=${encodeURIComponent(candidate)}`, {
              method: "GET",
              headers: buildAuthHeaders(),
              credentials: "include",
              signal: controller.signal,
            }),
          async () =>
            fetch(`${base}/api/users/validate-username`, {
              method: "POST",
              headers,
              credentials: "include",
              signal: controller.signal,
              body: JSON.stringify({ username: candidate }),
            }),
        ];

        let payload: unknown = null;
        let responseOk = false;
        for (const call of candidates) {
          const response = await call();
          if (!response.ok) {
            continue;
          }
          payload = await response.json().catch(() => ({}));
          responseOk = true;
          break;
        }

        if (!active || !responseOk) {
          return;
        }

        const parsed = payload as {
          available?: boolean;
          isAvailable?: boolean;
          valid?: boolean;
          isValid?: boolean;
          message?: string;
          error?: string;
          data?: { available?: boolean; isAvailable?: boolean; valid?: boolean; isValid?: boolean };
        };
        const available =
          parsed.available ??
          parsed.isAvailable ??
          parsed.data?.available ??
          parsed.data?.isAvailable;
        const valid =
          parsed.valid ??
          parsed.isValid ??
          parsed.data?.valid ??
          parsed.data?.isValid;

        if (typeof available === "boolean") {
          setIsUsernameAvailable(available);
          setUsernameValidationMessage(
            available ? "Username is available." : parsed.message || parsed.error || "Username is taken.",
          );
        } else if (typeof valid === "boolean") {
          setIsUsernameAvailable(valid);
          setUsernameValidationMessage(
            valid ? "Username is available." : parsed.message || parsed.error || "Username is invalid.",
          );
        } else {
          setIsUsernameAvailable(null);
          setUsernameValidationMessage("");
        }
      } catch {
        if (!active) {
          return;
        }
        setIsUsernameAvailable(null);
        setUsernameValidationMessage("");
      } finally {
        if (active) {
          setIsValidatingUsername(false);
        }
      }
    }, 350);

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [backend, username]);

  useEffect(() => {
    const fetchCountries = async () => {
      if (!backend) {
        setIsLoadingCountries(false);
        return;
      }

      try {
        const response = await fetch(`${backend.replace(/\/$/, "")}/api/countries/all`, {
          method: "GET",
          headers: buildAuthHeaders(),
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch countries");
        }

        const payload = (await response.json().catch(() => ({}))) as
          | string[]
          | {
              countries?: Array<string | { name?: string; country?: string; title?: string }>;
              data?: Array<string | { name?: string; country?: string; title?: string }>;
            };

        const rawList = Array.isArray(payload)
          ? payload
          : payload.countries ?? payload.data ?? [];

        const mapped = rawList
          .map((item) => {
            if (typeof item === "string") return item;
            return item.name ?? item.country ?? item.title ?? "";
          })
          .filter((item) => Boolean(item));

        setCountries(mapped);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch countries";
        toast.error(message);
        setCountries(["United States"]);
      } finally {
        setIsLoadingCountries(false);
      }
    };

    void fetchCountries();
  }, [backend]);

  const uploadProfilePicture = async (file: File) => {
    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsUploadingPicture(true);
    try {
      const formData = new FormData();
      formData.append("picture", file);

      const response = await fetch(`${backend.replace(/\/$/, "")}/api/users/me/picture`, {
        method: "POST",
        headers: buildAuthHeaders(),
        credentials: "include",
        body: formData,
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message || data.error || "Failed to upload picture");
      }

      setImagePreviewUrl(URL.createObjectURL(file));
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

  const handleContinue = async () => {
    if (!name) {
      toast.error("Please enter your name");
      return;
    }
    if (!title) {
      toast.error("Please enter your title");
      return;
    }
    if (!city.trim()) {
      toast.error("Please enter your city");
      return;
    }
    if (!stateValue.trim()) {
      toast.error("Please enter your state");
      return;
    }
    if (!country) {
      toast.error("Please select your country");
      return;
    }
    if (!email.trim()) {
      toast.error("Please enter your email");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      toast.error("Please enter a valid email");
      return;
    }
    if (!username.trim()) {
      toast.error("Please enter your username");
      return;
    }
    if (isUsernameAvailable === false) {
      toast.error("Username is not available");
      return;
    }
    if (!birthday) {
      toast.error("Please select your birthday");
      return;
    }

    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const response = await fetch(`${backend.replace(/\/$/, "")}/api/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
          name,
          title,
          bio,
          city: city.trim(),
          state: stateValue.trim(),
          country,
          email: email.trim(),
          username: username.trim(),
          birthday,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message || data.error || "Failed to save profile");
      }

      onNext({
        name,
        title,
        bio,
        city: city.trim(),
        state: stateValue.trim(),
        country,
        email: email.trim(),
        username: username.trim(),
        birthday,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save profile";
      toast.error(message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-6">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1.5 rounded-full transition-all ${
                  step <= 2
                    ? "w-12 bg-gradient-to-r from-primary to-accent"
                    : "w-8 bg-white/10"
                }`}
              />
            ))}
          </div>
          <h1 className="text-3xl font-bold mb-2">Create your profile</h1>
          <p className="text-muted-foreground">
            Tell us about yourself to help us personalize your experience
          </p>
        </div>

        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50 mb-8">
          <CardContent className="p-8 space-y-6">
            {/* Profile Picture */}
            <div className="flex flex-col items-center gap-4">
              <Avatar className="size-24 border-4 border-primary/30 ring-4 ring-primary/10">
                {imagePreviewUrl ? <AvatarImage src={imagePreviewUrl} alt={name || "Profile picture"} /> : null}
                <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-white">
                  {name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase() || <User className="size-12" />}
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
                {isUploadingPicture ? "Uploading..." : "Upload Photo"}
              </Button>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                type="text"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 border-white/10 bg-input-background focus:border-primary"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isEmailLocked}
                className="h-12 border-white/10 bg-input-background focus:border-primary disabled:opacity-70"
                required
              />
              {isEmailLocked ? (
                <p className="text-xs text-muted-foreground">Email is locked because OTP was verified by email.</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username *</Label>
              <Input
                id="username"
                type="text"
                placeholder="your_username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-12 border-white/10 bg-input-background focus:border-primary"
                required
              />
              <p
                className={`text-xs ${
                  isValidatingUsername
                    ? "text-muted-foreground"
                    : isUsernameAvailable === true
                      ? "text-emerald-400"
                      : isUsernameAvailable === false
                        ? "text-red-400"
                        : "text-muted-foreground"
                }`}
              >
                {isValidatingUsername
                  ? "Checking username..."
                  : usernameValidationMessage || "Choose a unique username."}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthday">Birthday *</Label>
              <Input
                id="birthday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="h-12 border-white/10 bg-input-background focus:border-primary"
                required
              />
            </div>

            {/* Slogan */}
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                type="text"
                placeholder="e.g., Professor of Dental Medicine | Researcher | Speaker"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-12 border-white/10 bg-input-background focus:border-primary"
                required
              />
              <p className="text-xs text-muted-foreground">
                A short, profound statement that captures the essence of your professional identity.
              </p>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                type="text"
                placeholder="Your city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-12 border-white/10 bg-input-background focus:border-primary"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                type="text"
                placeholder="Your state"
                value={stateValue}
                onChange={(e) => setStateValue(e.target.value)}
                className="h-12 border-white/10 bg-input-background focus:border-primary"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country">Country *</Label>
              <select
                id="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="h-12 w-full rounded-md border border-white/10 bg-input-background px-3 text-sm focus:border-primary focus:outline-none"
                required
              >
                <option value="">
                  {isLoadingCountries ? "Loading countries..." : "Select a country"}
                </option>
                {countries.map((countryName) => (
                  <option key={countryName} value={countryName}>
                    {countryName}
                  </option>
                ))}
              </select>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                placeholder="A brief introduction about yourself, your education, and professional background. This will be displayed on your profile."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="min-h-[120px] border-white/10 bg-input-background focus:border-primary resize-none"
                rows={5}
              />
            </div>
          </CardContent>
        </Card>

        <Button
          size="lg"
          onClick={handleContinue}
          disabled={isSavingProfile}
          className="w-full h-14 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/30"
        >
          {isSavingProfile ? "Saving..." : "Continue"}
          <ArrowRight className="size-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
