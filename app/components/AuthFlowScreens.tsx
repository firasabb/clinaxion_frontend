import { Toaster } from "sonner";
import { LoginPage } from "./LoginPage";
import { VerifyOtpPage } from "./VerifyOtpPage";
import { PasswordPage } from "./PasswordPage";
import { OnboardingStep1 } from "./OnboardingStep1";
import { OnboardingStep2 } from "./OnboardingStep2";
import { OnboardingStep3 } from "./OnboardingStep3";
import { OnboardingStep4 } from "./OnboardingStep4";
import type { AuthFlow } from "../types/app";

interface AuthFlowScreensProps {
  authFlow: AuthFlow;
  tempIdentifier: string;
  tempMethod: "email" | "phone";
  tempIsNewUser: boolean;
  onLandingContinue: (identifier: string, method: "email" | "phone", isNewUser: boolean) => void;
  onVerifyOtpBack: () => void;
  onVerifyOtpSuccess: (payload: {
    userId: string;
    userName: string;
    role: string | null;
    onBoardingStep: number;
    isOnboardingComplete: boolean;
    token: string;
  }) => void;
  onPasswordBack: () => void;
  onLoginSuccess: (userId: string, userName: string, token: string, onBoardingCompleted: boolean) => void;
  onStartOnboarding: (userId: string, identifier: string) => void;
  onOnboarding1Next: (specialty: string) => void;
  onOnboarding2Next: (data: {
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
  onOnboarding3Next: (categories: string[]) => void;
  onOnboarding4Complete: (isPremium: boolean) => void;
}

export function AuthFlowScreens({
  authFlow,
  tempIdentifier,
  tempMethod,
  tempIsNewUser,
  onLandingContinue,
  onVerifyOtpBack,
  onVerifyOtpSuccess,
  onPasswordBack,
  onLoginSuccess,
  onStartOnboarding,
  onOnboarding1Next,
  onOnboarding2Next,
  onOnboarding3Next,
  onOnboarding4Complete,
}: AuthFlowScreensProps) {
  if (authFlow === "landing") {
    return (
      <>
        <Toaster position="top-center" />
        <LoginPage onContinue={onLandingContinue} />
      </>
    );
  }

  if (authFlow === "password") {
    return (
      <>
        <Toaster position="top-center" />
        <PasswordPage
          identifier={tempIdentifier}
          method={tempMethod}
          isNewUser={tempIsNewUser}
          onBack={onPasswordBack}
          onSuccess={onLoginSuccess}
          onStartOnboarding={onStartOnboarding}
        />
      </>
    );
  }

  if (authFlow === "verify-otp") {
    return (
      <>
        <Toaster position="top-center" />
        <VerifyOtpPage
          identifier={tempIdentifier}
          method={tempMethod}
          onBack={onVerifyOtpBack}
          onVerified={onVerifyOtpSuccess}
        />
      </>
    );
  }

  if (authFlow === "onboarding-1") {
    return (
      <>
        <Toaster position="top-center" />
        <OnboardingStep1 onNext={onOnboarding1Next} />
      </>
    );
  }

  if (authFlow === "onboarding-2") {
    return (
      <>
        <Toaster position="top-center" />
        <OnboardingStep2
          onNext={onOnboarding2Next}
          emailInitialValue={tempMethod === "email" ? tempIdentifier : ""}
          isEmailLocked={tempMethod === "email"}
        />
      </>
    );
  }

  if (authFlow === "onboarding-3") {
    return (
      <>
        <Toaster position="top-center" />
        <OnboardingStep3 onNext={onOnboarding3Next} />
      </>
    );
  }

  if (authFlow === "onboarding-4") {
    return (
      <>
        <Toaster position="top-center" />
        <OnboardingStep4 onComplete={onOnboarding4Complete} />
      </>
    );
  }

  return null;
}
