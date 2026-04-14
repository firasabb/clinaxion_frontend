import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Switch } from "./ui/switch";
import { toast } from "sonner";

interface OnboardingStep3Props {
  onNext: (categories: string[]) => void;
}

type Tag = {
  id: string;
  name: string;
};

type CurrentUser = {
  specialty?: string | { name?: string; title?: string };
  specialtyName?: string;
  specialtyTitle?: string;
};

export function OnboardingStep3({ onNext }: OnboardingStep3Props) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(true);
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";

  const authToken = useMemo(() => {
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
  }, [authKey]);

  useEffect(() => {
    const fetchTags = async () => {
      if (!backend) {
        toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
        setIsLoadingTags(false);
        return;
      }

      try {
        const headers: Record<string, string> = {};
        if (authToken) {
          headers.Authorization = `Bearer ${authToken}`;
        }

        const userResponse = await fetch(`${backend.replace(/\/$/, "")}/api/users/me`, {
          method: "GET",
          headers,
          credentials: "include",
        });

        if (!userResponse.ok) {
          throw new Error("Failed to fetch current user");
        }

        const userPayload = (await userResponse.json().catch(() => ({}))) as {
          user?: CurrentUser;
          data?: { user?: CurrentUser };
        };
        const specialtyName =
          (typeof userPayload?.specialty === "object" ? userPayload.specialty?.name ?? userPayload.specialty?.title : "") ?? "";

        const portfolioResponse = await fetch(`${backend.replace(/\/$/, "")}/api/portfolios/me`, {
          method: "GET",
          headers,
          credentials: "include",
        });

        if (portfolioResponse.ok) {
          const portfolioPayload = (await portfolioResponse.json().catch(() => ({}))) as {
            isPublic?: boolean;
            portfolio?: { isPublic?: boolean };
            data?: { isPublic?: boolean; portfolio?: { isPublic?: boolean } };
          };
          const currentVisibility =
            portfolioPayload.isPublic ??
            portfolioPayload.portfolio?.isPublic ??
            portfolioPayload.data?.isPublic ??
            portfolioPayload.data?.portfolio?.isPublic;
          if (typeof currentVisibility === "boolean") {
            setIsPublic(currentVisibility);
          }
        }

        const tagsUrl = new URL(`${backend.replace(/\/$/, "")}/api/tags`);
        if (specialtyName.trim()) {
          tagsUrl.searchParams.set("search", specialtyName.trim());
        }

        const response = await fetch(tagsUrl.toString(), {
          method: "GET",
          headers,
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch tags");
        }

        const data = (await response.json().catch(() => ({}))) as
          | { data?: Array<{ _id?: string; id?: string; name?: string; title?: string }> }
          | Array<{ _id?: string; id?: string; name?: string; title?: string }>;

        const rawList = Array.isArray(data) ? data : data.data ?? [];
        const mapped = rawList
          .map((item) => ({
            id: item._id ?? item.id ?? "",
            name: item.name ?? item.title ?? "",
          }))
          .filter((item) => item.id && item.name);

        setTags(mapped);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch tags";
        toast.error(message);
      } finally {
        setIsLoadingTags(false);
      }
    };

    void fetchTags();
  }, [authToken, backend]);

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleContinue = async () => {
    if (selectedCategories.length === 0) {
      toast.error("Please select at least one category to follow");
      return;
    }

    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsSaving(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const response = await fetch(`${backend.replace(/\/$/, "")}/api/tags/me`, {
        method: "PUT",
        headers,
        credentials: "include",
        body: JSON.stringify({
          tagIds: selectedCategories,
          tags: selectedCategories,
          categories: selectedCategories,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message || data.error || "Failed to save selected tags");
      }

      const visibilityResponse = await fetch(`${backend.replace(/\/$/, "")}/api/portfolios/me`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({ isPublic }),
      });

      if (!visibilityResponse.ok) {
        const data = (await visibilityResponse.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message || data.error || "Failed to save portfolio visibility");
      }

      const updateUserOnboarding = await fetch(`${backend.replace(/\/$/, "")}/api/users/me`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({ onboardingStep: 4, onBoardingCompleted: true }),
      });

      if (!updateUserOnboarding.ok) {
        const data = (await updateUserOnboarding.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message || data.error || "Failed to update onboarding status");
      }

      onNext(selectedCategories);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save selected tags";
      toast.error(message);
    } finally {
      setIsSaving(false);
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
                  step <= 3
                    ? "w-12 bg-gradient-to-r from-primary to-accent"
                    : "w-8 bg-white/10"
                }`}
              />
            ))}
          </div>
          <h1 className="text-3xl font-bold mb-2">What interests you?</h1>
          <p className="text-muted-foreground">
            Select categories to discover inspiring content
          </p>
          {selectedCategories.length > 0 && (
            <p className="text-sm text-primary mt-2">
              {selectedCategories.length} selected
            </p>
          )}
        </div>

        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50 mb-4">
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-3">
              {isLoadingTags && (
                <p className="text-muted-foreground">Loading tags...</p>
              )}
              {!isLoadingTags && tags.map((tag) => {
                const isSelected = selectedCategories.includes(tag.id);

                return (
                  <button
                    key={tag.id}
                    onClick={() => toggleCategory(tag.id)}
                    className="group relative"
                  >
                    <Badge
                      className={`
                        border px-6 py-3 text-base cursor-pointer transition-all
                        ${isSelected
                          ? "bg-primary/20 text-primary border-primary/40 shadow-lg scale-105"
                          : "bg-secondary/30 text-muted-foreground border-white/10 hover:border-white/30"
                        }
                      `}
                    >
                      {tag.name}
                      {isSelected && (
                        <Check className="size-4 ml-2 inline-block" />
                      )}
                    </Badge>
                  </button>
                );
              })}
              {!isLoadingTags && tags.length === 0 && (
                <p className="text-muted-foreground">No tags available.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50 mb-5">
          <CardContent className="p-6">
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
          </CardContent>
        </Card>

        <Button
          size="lg"
          onClick={handleContinue}
          disabled={isLoadingTags || isSaving}
          className="w-full h-14 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/30"
        >
          {isSaving ? "Saving..." : "Continue"}
          <ArrowRight className="size-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
