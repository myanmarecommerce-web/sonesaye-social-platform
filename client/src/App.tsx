import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import BottomNavigation from "./components/BottomNavigation";
import Login from "./pages/Login";
import Feed from "./pages/Feed";
import Reels from "./pages/Reels";
import ReelsEnhanced from "./pages/ReelsEnhanced";
import Marketplace from "./pages/Marketplace";
import MarketplaceDashboard from "./pages/MarketplaceDashboard";
import Messenger from "./pages/Messenger";
import MessengerEnhanced from "./pages/MessengerEnhanced";
import Profile from "./pages/Profile";
import Groups from "./pages/Groups";
import Watch from "./pages/Watch";
import Saved from "./pages/Saved";
import AdsManager from "./pages/AdsManager";

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return null;
  }

  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/login"} component={Login} />
      <Route path={"/"} component={isAuthenticated ? Feed : Login} />
      <Route path={"/profile/:id"} component={isAuthenticated ? Profile : Login} />
      <Route path={"/groups"} component={isAuthenticated ? Groups : Login} />
      <Route path={"/watch"} component={isAuthenticated ? Watch : Login} />
      <Route path={"/reels"} component={isAuthenticated ? ReelsEnhanced : Login} />
      <Route path={"/marketplace"} component={isAuthenticated ? Marketplace : Login} />
      <Route path={"/marketplace-dashboard"} component={isAuthenticated ? MarketplaceDashboard : Login} />
      <Route path={"/messenger"} component={isAuthenticated ? MessengerEnhanced : Login} />
      <Route path={"/ads-manager"} component={isAuthenticated ? AdsManager : Login} />
      <Route path={"/saved"} component={isAuthenticated ? Saved : Login} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - Using light theme with Navy Blue, Gold, and White color palette
// - Colors are defined in index.css with CSS variables
// - Theme is consistent across all components
// - Primary: Navy Blue (#001F3F), Accent: Gold (#D4AF37), Background: White (#FFFFFF)

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
          <BottomNavigation />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
