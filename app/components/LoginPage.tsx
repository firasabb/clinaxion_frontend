import { useState } from "react";
import { Mail, ArrowRight, HeartPulse } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { toast } from "sonner";

interface ImportMetaEnv {
  readonly VITE_BACKEND: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface LoginPageProps {
  onContinue: (identifier: string, method: "email" | "phone", isNewUser: boolean) => void;
}

type RequestOtpResponse = {
  isNewUser?: boolean;
  newUser?: boolean;
  user?: {
    isNew?: boolean;
    isNewUser?: boolean;
  };
  message?: string;
  error?: string;
};

export function LoginPage({ onContinue }: LoginPageProps) {
  const [identifier, setIdentifier] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedIdentifier = identifier.trim();

    if (!normalizedIdentifier) {
      toast.error("Please enter your email");
      return;
    }

    if (!normalizedIdentifier.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    const backend = import.meta.env.VITE_BACKEND as string | undefined;
    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${backend.replace(/\/$/, "")}/api/auth/request-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: "email",
          identifier: normalizedIdentifier,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as RequestOtpResponse;

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to request OTP");
      }

      const isNewUser =
        data.isNewUser ??
        data.newUser ??
        data.user?.isNewUser ??
        data.user?.isNew ??
        false;

      toast.success(data.message || "OTP sent successfully");
      onContinue(normalizedIdentifier, "email", isNewUser);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to request OTP";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="size-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-primary via-accent to-primary p-0.5 shadow-2xl shadow-primary/30">
            <div className="size-full rounded-3xl bg-background flex items-center justify-center">
              <HeartPulse className="size-10 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent mb-3">
            ClinAxion
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed">
            Medical & dental data annotation and labeling platform.
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50 backdrop-blur-xl shadow-2xl">
          <CardContent className="p-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-foreground mb-1">Sign in to your account</h2>
              <p className="text-sm text-muted-foreground">
                Enter your email address to receive a one-time passcode.
              </p>
            </div>

            <form onSubmit={handleContinue} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Email address</label>
                <div className="relative mt-2">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="pl-12 h-14 text-lg border-white/10 bg-input-background focus:border-primary"
                    autoFocus
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isLoading}
                className="w-full h-14 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/30"
              >
                {isLoading ? "Sending code..." : "Continue"}
                <ArrowRight className="size-5 ml-2" />
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
