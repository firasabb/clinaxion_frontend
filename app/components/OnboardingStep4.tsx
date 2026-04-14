import { Crown, Check, Sparkles, Zap, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";

interface OnboardingStep4Props {
  onComplete: (isPremium: boolean) => void;
}

export function OnboardingStep4({ onComplete }: OnboardingStep4Props) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-6">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className="w-12 h-1.5 rounded-full bg-gradient-to-r from-primary to-accent"
              />
            ))}
          </div>
          <h1 className="text-3xl font-bold mb-2">Choose your plan</h1>
          <p className="text-muted-foreground">
            Start for free or unlock premium features
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Free Plan */}
          <Card className="border-white/10 bg-gradient-to-br from-card to-card/50 relative">
            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <CardTitle className="text-2xl">Free</CardTitle>
                <Badge variant="outline" className="border-white/20">
                  No credit card required
                </Badge>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold">$0</span>
                <span className="text-muted-foreground">/forever</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="size-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">Create unlimited portfolios</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="size-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">Upload up to 50 artworks</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="size-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">Basic analytics</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="size-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">Progress tracking</span>
                </li>
              </ul>

              <Button
                size="lg"
                variant="outline"
                onClick={() => onComplete(false)}
                className="w-full h-12 border-white/20 hover:bg-white/5"
              >
                Continue with Free
              </Button>
            </CardContent>
          </Card>

          {/* Premium Plan */}
          <Card className="border-primary/50 bg-gradient-to-br from-primary/10 via-card to-accent/10 relative overflow-hidden shadow-xl shadow-primary/20">
            <div className="absolute top-4 right-4">
              <Badge className="bg-gradient-to-r from-primary to-accent border-0">
                <Sparkles className="size-3 mr-1" />
                Popular
              </Badge>
            </div>
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2">
                <Crown className="size-6 text-primary" />
                Premium
              </CardTitle>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  $9.99
                </span>
                <span className="text-muted-foreground">/month</span>
              </div>
              <p className="text-sm text-muted-foreground">or $99/year (save 17%)</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="size-5 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Check className="size-3 text-white" />
                  </div>
                  <span>
                    <strong>Everything in Free</strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Zap className="size-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Unlimited artwork uploads</span>
                </li>
                <li className="flex items-start gap-3">
                  <Star className="size-5 text-accent mt-0.5 flex-shrink-0" />
                  <span>Advanced analytics & insights</span>
                </li>
                <li className="flex items-start gap-3">
                  <Crown className="size-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>Custom portfolio themes</span>
                </li>
                <li className="flex items-start gap-3">
                  <Sparkles className="size-5 text-accent mt-0.5 flex-shrink-0" />
                  <span>Priority support</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="size-5 text-primary mt-0.5 flex-shrink-0" />
                  <span>No watermarks</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="size-5 text-accent mt-0.5 flex-shrink-0" />
                  <span>Early access to new features</span>
                </li>
              </ul>

              <Button
                size="lg"
                onClick={() => onComplete(true)}
                className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/30"
              >
                <Crown className="size-4 mr-2" />
                Start Premium Trial
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                7-day free trial • Cancel anytime
              </p>
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          You can upgrade or downgrade your plan at any time from settings
        </p>
      </div>
    </div>
  );
}
