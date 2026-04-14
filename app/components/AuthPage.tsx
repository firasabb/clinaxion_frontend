import { useState } from "react";
import { Mail, Phone, ArrowRight, Palette } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { toast } from "sonner";

interface AuthPageProps {
  onAuthSuccess: (userId: string, name: string) => void;
}

export function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [loginMethod, setLoginMethod] = useState<"email" | "phone">("email");
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Register form state
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    const identifier = loginMethod === "email" ? loginEmail : loginPhone;
    if (!identifier || !loginPassword) {
      toast.error("Please fill in all fields");
      return;
    }

    // Get stored users
    const storedUsers = localStorage.getItem("artist-portfolio-users");
    const users = storedUsers ? JSON.parse(storedUsers) : [];

    // Find user
    const user = users.find((u: any) => 
      (loginMethod === "email" ? u.email === loginEmail : u.phone === loginPhone) &&
      u.password === loginPassword
    );

    if (user) {
      toast.success("Welcome back!");
      onAuthSuccess(user.id, user.name);
    } else {
      toast.error("Invalid credentials. Please try again.");
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();

    const identifier = loginMethod === "email" ? registerEmail : registerPhone;
    
    if (!registerName || !identifier || !registerPassword || !registerConfirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }

    if (registerPassword !== registerConfirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (registerPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    // Validate email format
    if (loginMethod === "email" && !registerEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Validate phone format
    if (loginMethod === "phone" && registerPhone.length < 10) {
      toast.error("Please enter a valid phone number");
      return;
    }

    // Get stored users
    const storedUsers = localStorage.getItem("artist-portfolio-users");
    const users = storedUsers ? JSON.parse(storedUsers) : [];

    // Check if user already exists
    const existingUser = users.find((u: any) => 
      loginMethod === "email" ? u.email === registerEmail : u.phone === registerPhone
    );

    if (existingUser) {
      toast.error("An account with this " + loginMethod + " already exists");
      return;
    }

    // Create new user
    const newUser = {
      id: Date.now().toString(),
      name: registerName,
      email: loginMethod === "email" ? registerEmail : "",
      phone: loginMethod === "phone" ? registerPhone : "",
      password: registerPassword,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem("artist-portfolio-users", JSON.stringify(users));

    toast.success("Account created successfully!");
    onAuthSuccess(newUser.id, newUser.name);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="size-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Palette className="size-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent mb-2">
            Artist Portfolio
          </h1>
          <p className="text-muted-foreground">
            Track your creative journey and showcase your work
          </p>
        </div>

        {/* Auth Card */}
        <Card className="border-white/10 bg-gradient-to-br from-card to-card/50">
          <CardHeader>
            <div className="flex gap-2 mb-4">
              <Button
                variant={authMode === "login" ? "default" : "ghost"}
                className={authMode === "login" ? "flex-1 bg-gradient-to-r from-primary to-accent" : "flex-1"}
                onClick={() => setAuthMode("login")}
              >
                Login
              </Button>
              <Button
                variant={authMode === "register" ? "default" : "ghost"}
                className={authMode === "register" ? "flex-1 bg-gradient-to-r from-primary to-accent" : "flex-1"}
                onClick={() => setAuthMode("register")}
              >
                Register
              </Button>
            </div>
            <CardTitle>
              {authMode === "login" ? "Welcome back" : "Create an account"}
            </CardTitle>
            <CardDescription>
              {authMode === "login" 
                ? "Login to access your portfolio" 
                : "Start tracking your artistic progress"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={loginMethod} onValueChange={(v) => setLoginMethod(v as "email" | "phone")} className="mb-6">
              <TabsList className="grid w-full grid-cols-2 bg-secondary/50">
                <TabsTrigger value="email" className="flex items-center gap-2">
                  <Mail className="size-4" />
                  Email
                </TabsTrigger>
                <TabsTrigger value="phone" className="flex items-center gap-2">
                  <Phone className="size-4" />
                  Phone
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {authMode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                {loginMethod === "email" ? (
                  <div>
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="name@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="border-white/10 bg-input-background"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="login-phone">Phone Number</Label>
                    <Input
                      id="login-phone"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      className="border-white/10 bg-input-background"
                      required
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="border-white/10 bg-input-background"
                    required
                  />
                </div>
                <Button type="submit" className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90">
                  Login
                  <ArrowRight className="size-4 ml-2" />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label htmlFor="register-name">Full Name</Label>
                  <Input
                    id="register-name"
                    type="text"
                    placeholder="Your name"
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    className="border-white/10 bg-input-background"
                    required
                  />
                </div>
                {loginMethod === "email" ? (
                  <div>
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="name@example.com"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      className="border-white/10 bg-input-background"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="register-phone">Phone Number</Label>
                    <Input
                      id="register-phone"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={registerPhone}
                      onChange={(e) => setRegisterPhone(e.target.value)}
                      className="border-white/10 bg-input-background"
                      required
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="register-password">Password</Label>
                  <Input
                    id="register-password"
                    type="password"
                    placeholder="Create a password (min 6 characters)"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    className="border-white/10 bg-input-background"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="register-confirm-password">Confirm Password</Label>
                  <Input
                    id="register-confirm-password"
                    type="password"
                    placeholder="Confirm your password"
                    value={registerConfirmPassword}
                    onChange={(e) => setRegisterConfirmPassword(e.target.value)}
                    className="border-white/10 bg-input-background"
                    required
                  />
                </div>
                <Button type="submit" className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90">
                  Create Account
                  <ArrowRight className="size-4 ml-2" />
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          {authMode === "login" ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
            className="text-primary hover:text-accent transition-colors font-medium"
          >
            {authMode === "login" ? "Register now" : "Login here"}
          </button>
        </p>
      </div>
    </div>
  );
}
