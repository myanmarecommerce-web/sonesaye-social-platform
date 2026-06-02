import { useEffect } from "react";
import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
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
                src="/manus-storage/myanmarecommerce-logo_23aadab7.png"
                alt="Myanmarecommerce"
                className="h-24 w-24 object-contain"
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-primary">Myanmarecommerce</h1>
              <p className="text-muted-foreground mt-2">
                Connect, Share, and Grow Together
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
                <h3 className="font-semibold text-foreground">Social Networking</h3>
                <p className="text-sm text-muted-foreground">Connect with friends and family</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-primary text-sm font-bold">✓</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Video & Reels</h3>
                <p className="text-sm text-muted-foreground">Share and discover amazing content</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-primary text-sm font-bold">✓</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Marketplace</h3>
                <p className="text-sm text-muted-foreground">Buy and sell with confidence</p>
              </div>
            </div>
          </div>

          {/* Sign In Button */}
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="w-full bg-primary text-primary-foreground hover:opacity-90 py-6 text-lg font-semibold rounded-lg transition-all"
          >
            Sign In with Manus
          </Button>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-muted-foreground">New to Myanmarecommerce?</span>
            </div>
          </div>

          {/* Sign Up Info */}
          <div className="text-center">
            <p className="text-muted-foreground text-sm mb-3">
              Create an account to get started
            </p>
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              variant="outline"
              className="w-full border-primary text-primary hover:bg-primary/10"
            >
              Create Account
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
            <p>© 2026 Myanmarecommerce. All rights reserved.</p>
          </div>
        </div>

        {/* Background Accent */}
        <div className="absolute top-10 right-10 w-40 h-40 bg-accent/20 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-10 left-10 w-40 h-40 bg-accent/10 rounded-full blur-3xl -z-10"></div>
      </div>
    </div>
  );
}
