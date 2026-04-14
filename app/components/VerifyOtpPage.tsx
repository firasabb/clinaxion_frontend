import { useState } from "react";
import { ArrowLeft, RefreshCcw, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "./ui/input-otp";
import { toast } from "sonner";

interface VerifyOtpPageProps {
  identifier: string;
  method: "email" | "phone";
  onBack: () => void;
  onVerified: (payload: {
    userId: string;
    userName: string;
    role: string | null;
    onBoardingStep: number;
    isOnboardingComplete: boolean;
    token: string;
  }) => void;
}

interface VerifyOtpResponse {
  message?: string;
  error?: string;
  token?: string;
  accessToken?: string;
  user?: {
    _id?: string;
    id?: string;
    name?: string;
    fullName?: string;
    username?: string;
    role?: string;
    onBoardingStep?: number;
    onboardingStep?: number;
    onBoardingCompleted?: boolean;
    isOnboardingCompleted?: boolean;
    onboardingCompleted?: boolean;
  };
  data?: {
    user?: {
      _id?: string;
      id?: string;
      name?: string;
      fullName?: string;
      username?: string;
      role?: string;
      onBoardingStep?: number;
      onboardingStep?: number;
      onBoardingCompleted?: boolean;
      isOnboardingCompleted?: boolean;
      onboardingCompleted?: boolean;
    };
  };
}

export function VerifyOtpPage({
  identifier,
  method,
  onBack,
  onVerified,
}: VerifyOtpPageProps) {
  const [otp, setOtp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const backend = import.meta.env.VITE_BACKEND as string | undefined;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    if (otp.length !== 6) {
      toast.error("Please enter the 6-digit OTP.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${backend.replace(/\/$/, "")}/api/auth/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method,
          identifier,
          otp,
          code: otp,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as VerifyOtpResponse;
      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to verify OTP");
      }

      const user = data.user ?? data.data?.user;
      const userId = user?._id ?? user?.id;
      const userName = user?.name ?? user?.fullName ?? user?.username ?? "User";
      const role = user?.role ?? null;
      const onBoardingStep = Number(user?.onBoardingStep ?? user?.onboardingStep ?? 0);
      const isOnboardingComplete =
        user?.onBoardingCompleted ??
        user?.isOnboardingCompleted ??
        user?.onboardingCompleted ??
        false;

      if (!userId) {
        throw new Error("OTP verified but user information is missing from response.");
      }

      toast.success(data.message || "OTP verified successfully");
      onVerified({
        userId,
        userName,
        role,
        onBoardingStep,
        isOnboardingComplete,
        token: data.token ?? data.accessToken ?? "",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to verify OTP";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!backend) {
      toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
      return;
    }

    setIsResending(true);
    try {
      const response = await fetch(`${backend.replace(/\/$/, "")}/api/auth/request-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method,
          identifier,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as VerifyOtpResponse;
      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to resend OTP");
      }

      toast.success(data.message || "OTP resent successfully");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to resend OTP";
      toast.error(message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Button variant="ghost" onClick={onBack} className="mb-6 hover:bg-white/5">
          <ArrowLeft className="size-4 mr-2" />
          Back
        </Button>

        <div className="text-center mb-8">
          <div className="size-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <ShieldCheck className="size-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Verify OTP</h1>
          <p className="text-muted-foreground">
            Enter the 6-digit code sent to {identifier}
          </p>
        </div>

        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50">
          <CardContent className="p-8">
            <form onSubmit={handleVerify} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">One-time password</label>
                <div className="flex justify-center mt-2">
                  <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90"
              >
                {isSubmitting ? "Verifying..." : "Verify OTP"}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={isResending}
                onClick={handleResendOtp}
                className="w-full h-12 border-white/20 hover:bg-white/5"
              >
                <RefreshCcw className="size-4 mr-2" />
                {isResending ? "Resending..." : `Resend OTP to ${method}`}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
