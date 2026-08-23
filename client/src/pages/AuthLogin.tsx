import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export default function AuthLogin() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Load remembered email on component mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('sonesaye_remembered_email');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  // Redirect if already authenticated
  if (isAuthenticated && !authLoading) {
    navigate("/");
    return null;
  }

  const handleRememberMeChange = (checked: boolean) => {
    setRememberMe(checked);
    if (checked) {
      // Store email only, never store password
      localStorage.setItem('sonesaye_remembered_email', email);
    } else {
      // Clear remembered data
      localStorage.removeItem('sonesaye_remembered_email');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Handle Remember Me before submission
      if (rememberMe && !isSignUp) {
        localStorage.setItem('sonesaye_remembered_email', email);
      } else {
        localStorage.removeItem('sonesaye_remembered_email');
      }

      if (isSignUp) {
        // Sign up
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || t('auth.registrationFailed'));
        }

        // Success - redirect to home
        window.location.href = "/";
      } else {
        // Login
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || t('auth.loginFailed'));
        }

        // Success - redirect to home
        window.location.href = "/";
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.errorOccurred'));
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary/90 to-primary/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="p-8 space-y-8 shadow-2xl">
          {/* Logo & Branding */}
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <img
                src="/manus-storage/1000023718_b6fea7f4.png"
                alt="Sonesaye"
                className="h-24 w-24 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-primary">Sonesaye</h1>
              <p className="text-muted-foreground mt-2">
                {isSignUp ? t('auth.createAccount') : t('auth.welcomeBack')}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                {t('common.emailAddress')}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                {t('common.password')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                  disabled={isLoading}
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {isSignUp && (
                <p className="text-xs text-muted-foreground">
                  {t('auth.minimum8Characters')}
                </p>
              )}
            </div>

            {/* Remember Me Checkbox - Only show on login */}
            {!isSignUp && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember-me"
                  checked={rememberMe}
                  onCheckedChange={handleRememberMeChange}
                  disabled={isLoading}
                />
                <label
                  htmlFor="remember-me"
                  className="text-sm font-medium text-foreground cursor-pointer hover:text-primary transition-colors"
                >
                  {t('auth.rememberMe')}
                </label>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:opacity-90 py-6 text-lg font-semibold rounded-lg transition-all"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isSignUp ? t('auth.creatingAccount') : t('auth.signingIn')}
                </>
              ) : isSignUp ? (
                t('auth.createAccount')
              ) : (
                t('auth.signIn')
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-muted-foreground">
                {isSignUp ? t('auth.alreadyHaveAccount') : t('auth.newToSonesaye')}
              </span>
            </div>
          </div>

          {/* Toggle Sign Up / Login */}
          <Button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
              setEmail("");
              setPassword("");
              setShowPassword(false);
            }}
            variant="outline"
            className="w-full border-primary text-primary hover:bg-primary/10"
            disabled={isLoading}
          >
            {isSignUp ? t('auth.signInInstead') : t('auth.createAccount')}
          </Button>

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground space-y-2">
            <div className="flex justify-center gap-3">
              <a href="#" className="hover:text-primary">
                {t('footer.privacy')}
              </a>
              <span>•</span>
              <a href="#" className="hover:text-primary">
                {t('footer.terms')}
              </a>
              <span>•</span>
              <a href="#" className="hover:text-primary">
                {t('buttons.help')}
              </a>
            </div>
            <p>© 2026 Sonesaye. All rights reserved.</p>
          </div>
        </Card>

        {/* Background Accent */}
        <div className="absolute top-10 right-10 w-40 h-40 bg-accent/20 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-10 left-10 w-40 h-40 bg-accent/10 rounded-full blur-3xl -z-10"></div>
      </div>
    </div>
  );
}
