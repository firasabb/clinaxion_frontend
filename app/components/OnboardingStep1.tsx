import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { toast } from "sonner";

interface OnboardingStep1Props {
  onNext: (specialty: string) => void;
}

type Specialty = {
  id: string;
  name: string;
};

export function OnboardingStep1({ onNext }: OnboardingStep1Props) {
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("");
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [isLoadingSpecialties, setIsLoadingSpecialties] = useState(true);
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
    const fetchSpecialties = async () => {
      if (!backend) {
        toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
        setIsLoadingSpecialties(false);
        return;
      }

      try {
        const headers: Record<string, string> = {};
        if (authToken) {
          headers.Authorization = `Bearer ${authToken}`;
        }

        const response = await fetch(`${backend.replace(/\/$/, "")}/api/specialties`, {
          method: "GET",
          headers,
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch specialties");
        }

        const data = (await response.json().catch(() => ({}))) as
          | { specialties?: Array<{ _id?: string; id?: string; name?: string; title?: string }> }
          | { data?: Array<{ _id?: string; id?: string; name?: string; title?: string }> }
          | Array<{ _id?: string; id?: string; name?: string; title?: string }>;

        const rawList = Array.isArray(data)
          ? data
          : data.specialties ?? data.data ?? [];

        const mapped = rawList
          .map((item) => ({
            id: item._id ?? item.id ?? "",
            name: item.name ?? item.title ?? "",
          }))
          .filter((item) => item.id && item.name);

        if (mapped.length > 0) {
          setSpecialties(mapped);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch specialties";
        toast.error(message);
      } finally {
        setIsLoadingSpecialties(false);
      }
    };

    void fetchSpecialties();
  }, [authToken, backend]);


  // Save the selected specialty
  const handleContinue = async () => {
    if (!selectedSpecialty) {
      toast.error("Please select your specialty");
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

      const response = await fetch(`${backend.replace(/\/$/, "")}/api/users/me`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({
          specialtyId: selectedSpecialty,
          specialty: selectedSpecialty,
          specialties: [selectedSpecialty],
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message || data.error || "Failed to save specialty");
      }

      onNext(selectedSpecialty);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save specialty";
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
                  step === 1 
                    ? "w-12 bg-gradient-to-r from-primary to-accent" 
                    : "w-8 bg-white/10"
                }`}
              />
            ))}
          </div>
          <h1 className="text-3xl font-bold mb-2">What's your specialty?</h1>
          <p className="text-muted-foreground">
            Choose your specialty from the options below
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {isLoadingSpecialties && (
            <p className="col-span-full text-center text-muted-foreground">Loading specialties...</p>
          )}
          {!isLoadingSpecialties && specialties.map((specialty) => {
            const isSelected = selectedSpecialty === specialty.id;
            
            return (
              <Card
                key={specialty.id}
                onClick={() => setSelectedSpecialty(specialty.id)}
                className={`cursor-pointer transition-all border-2 ${
                  isSelected
                    ? "border-primary bg-gradient-to-br from-card to-primary/10 shadow-lg shadow-primary/20"
                    : "border-white/10 bg-gradient-to-br from-card to-card/50 hover:border-white/30"
                }`}
              >
                <CardContent className="p-6 flex items-center gap-4">
                  <div
                    className={`size-6 rounded-sm border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/30 bg-transparent"
                    }`}
                  >
                    {isSelected ? <Check className="size-4" /> : null}
                  </div>
                  <span className="text-lg font-semibold">{specialty.name}</span>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Button
          size="lg"
          onClick={handleContinue}
          disabled={isLoadingSpecialties || isSaving}
          className="w-full h-14 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/30"
        >
          {isSaving ? "Saving..." : "Continue"}
          <ArrowRight className="size-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
