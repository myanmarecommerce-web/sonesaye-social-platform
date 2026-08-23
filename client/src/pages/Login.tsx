import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate("/");
    }
  }, [isAuthenticated, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary/90 to-primary/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-8">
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
                {t('auth.welcomeBack') || 'Connect, Share, and Grow Together'}
              </p>
            </div>
          </div>

          {/* Features List */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-primary text-sm font-bold">✓</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{t('common.home') || 'Social Networking'}</h3>
                <p className="text-sm text-muted-foreground">{t('feed.whatOnYourMind') || 'Connect with friends and family'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-primary text-sm font-bold">✓</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{t('navigation.reels') || 'Video & Reels'}</h3>
                <p className="text-sm text-muted-foreground">{t('feed.beFirstToShare') || 'Share and discover amazing content'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-primary text-sm font-bold">✓</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{t('common.marketplace') || 'Marketplace'}</h3>
                <p className="text-sm text-muted-foreground">{t('marketplace.marketplace') || 'Buy and sell with confidence'}</p>
              </div>
            </div>
          </div>

          {/* Sign In Button */}
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="w-full bg-primary text-primary-foreground hover:opacity-90 py-6 text-lg font-semibold rounded-lg transition-all"
          >
            {t('auth.signIn') || 'Sign In with Manus'}
          </Button>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-muted-foreground">{t('auth.dontHaveAccount') || 'New to Sonesaye?'}</span>
            </div>
          </div>

          {/* Sign Up Info */}
          <div className="text-center">
            <p className="text-muted-foreground text-sm mb-3">
              {t('auth.registerSuccess') || 'Create an account to get started'}
            </p>
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              variant="outline"
              className="w-full border-primary text-primary hover:bg-primary/10"
            >
              {t('auth.signUp') || 'Create Account'}
            </Button>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground space-y-2">
            <div className="flex justify-center gap-3">
              <a href="#" className="hover:text-primary">Privacy</a>
              <span>•</span>
              <a href="#" className="hover:text-primary">Terms</a>
              <span>•</span>
              <a href="#" className="hover:text-primary">Help</a>
            </div>
            <p>© 2026 Sonesaye. All rights reserved.</p>
          </div>
        </div>

        {/* Background Accent */}
        <div className="absolute top-10 right-10 w-40 h-40 bg-accent/20 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-10 left-10 w-40 h-40 bg-accent/10 rounded-full blur-3xl -z-10"></div>
      </div>
    </div>
  );
}
