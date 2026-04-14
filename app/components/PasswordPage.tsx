import { useState } from "react";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { toast } from "sonner";

interface PasswordPageProps {
  identifier: string;
  method: "email" | "phone";
  isNewUser: boolean;
  onBack: () => void;
  onSuccess: (userId: string, userName: string, token: string, onBoardingCompleted: boolean) => void;
  onStartOnboarding: (userId: string, identifier: string) => void;
}

export function PasswordPage({ 
  identifier, 
  method, 
  isNewUser, 
  onBack, 
  onSuccess,
  onStartOnboarding 
}: PasswordPageProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!password) {
      toast.error("Please enter a password");
      return;
    }

    if (isNewUser) {
      if (!confirmPassword) {
        toast.error("Please confirm your password");
        return;
      }

      if (password !== confirmPassword) {
        toast.error("Passwords do not match");
        return;
      }

      if (password.length < 6) {
        toast.error("Password must be at least 6 characters");
        return;
      }

      // Create new user
      setIsLoading(true);
      setTimeout(() => {
        const storedUsers = localStorage.getItem("artist-portfolio-users");
        const users = storedUsers ? JSON.parse(storedUsers) : [];

        const newUser = {
          id: Date.now().toString(),
          email: method === "email" ? identifier : "",
          phone: method === "phone" ? identifier : "",
          password: password,
          createdAt: new Date().toISOString(),
          onboardingComplete: false,
        };

        users.push(newUser);
        localStorage.setItem("artist-portfolio-users", JSON.stringify(users));

        setIsLoading(false);
        toast.success("Account created! Let's set up your profile");
        onStartOnboarding(newUser.id, identifier);
      }, 500);
    } else {
      // Login existing user
      setIsLoading(true);
      setTimeout(() => {
        const storedUsers = localStorage.getItem("artist-portfolio-users");
        const users = storedUsers ? JSON.parse(storedUsers) : [];

        const user = users.find((u: any) => 
          (method === "email" ? u.email === identifier : u.phone === identifier) &&
          u.password === password
        );

        setIsLoading(false);

        if (user) {
          if (user.onboardingComplete) {
            toast.success("Welcome back!");
            onSuccess(user.id, user.name || "Clinician", user.token || "", true);
          } else {
            toast.success("Please complete your profile");
            onStartOnboarding(user.id, identifier);
          }
        } else {
          toast.error("Incorrect password. Please try again.");
        }
      }, 500);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Button
          variant="ghost"
          onClick={onBack}
          className="mb-6 hover:bg-white/5"
        >
          <ArrowLeft className="size-4 mr-2" />
          Back
        </Button>

        <div className="text-center mb-8">
          <div className="size-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <KeyRound className="size-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">
            {isNewUser ? "Create a password" : "Welcome back"}
          </h1>
          <p className="text-muted-foreground">
            {isNewUser 
              ? "Secure your account with a strong password" 
              : `Enter your password for ${identifier}`}
          </p>
        </div>

        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50">
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">
                  {isNewUser ? "Create password" : "Password"}
                </label>
                <Input
                  type="password"
                  placeholder={isNewUser ? "Minimum 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 border-white/10 bg-input-background focus:border-primary"
                  autoFocus
                  required
                />
              </div>

              {isNewUser && (
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">Confirm password</label>
                  <Input
                    type="password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-12 border-white/10 bg-input-background focus:border-primary"
                    required
                  />
                </div>
              )}

              <Button 
                type="submit" 
                size="lg"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90"
              >
                {isLoading ? "Please wait..." : isNewUser ? "Create Account" : "Login"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
