import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Home,
  ShoppingBag,
  Tv,
  MessageCircle,
} from "lucide-react";

interface NavItem {
  label: string;
  icon: React.ReactNode;
  href: string;
}

export default function BottomNavigation() {
  const [location, setLocation] = useLocation();

  const navItems: NavItem[] = [
    { label: "Feed", icon: <Home className="h-6 w-6" />, href: "/" },
    { label: "Marketplace", icon: <ShoppingBag className="h-6 w-6" />, href: "/marketplace" },
    { label: "Reels", icon: <Tv className="h-6 w-6" />, href: "/reels" },
    { label: "Messenger", icon: <MessageCircle className="h-6 w-6" />, href: "/messenger" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-white border-t border-border shadow-lg z-50">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Button
              key={item.href}
              variant="ghost"
              className={`flex flex-col items-center justify-center h-16 w-full rounded-none transition-colors ${
                isActive
                  ? "text-primary bg-secondary"
                  : "text-muted-foreground hover:text-primary"
              }`}
              onClick={() => setLocation(item.href)}
            >
              <div className="flex flex-col items-center gap-1">
                {item.icon}
                <span className="text-xs font-semibold">{item.label}</span>
              </div>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}
