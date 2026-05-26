import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import Login from "./pages/Login";
import Feed from "./pages/Feed";
import Reels from "./pages/Reels";
import Marketplace from "./pages/Marketplace";
import Messenger from "./pages/Messenger";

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
      <Route path={"/reels"} component={isAuthenticated ? Reels : Login} />
      <Route path={"/marketplace"} component={isAuthenticated ? Marketplace : Login} />
      <Route path={"/messenger"} component={isAuthenticated ? Messenger : Login} />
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
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
