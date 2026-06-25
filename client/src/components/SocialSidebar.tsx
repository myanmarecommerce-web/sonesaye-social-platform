import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Home,
  Users,
  Video,
  Tv,
  ShoppingBag,
  MessageCircle,
  Bookmark,
  Settings,
  Zap,
} from "lucide-react";

interface NavItem {
  label: string;
  icon: React.ReactNode;
  href: string;
  badge?: string;
}

/**
 * @deprecated Use SonesayeChatSidebar instead
 */
export const MessengerSidebar = SocialSidebar;

export default function SocialSidebar() {
  const { t } = useTranslation();
  const navItems: NavItem[] = [
    { label: t('navigation.home'), icon: <Home className="h-5 w-5" />, href: "/" },
    { label: t('navigation.groups'), icon: <Users className="h-5 w-5" />, href: "/groups" },
    { label: t('navigation.watch'), icon: <Video className="h-5 w-5" />, href: "/watch" },
    { label: t('navigation.reels'), icon: <Tv className="h-5 w-5" />, href: "/reels" },
    { label: t('navigation.live'), icon: <Zap className="h-5 w-5" />, href: "/live" },
    { label: t('navigation.marketplace'), icon: <ShoppingBag className="h-5 w-5" />, href: "/marketplace" },
    { label: t('navigation.chat'), icon: <MessageCircle className="h-5 w-5" />, href: "/sonesaye-chat" },
    { label: t('navigation.saved'), icon: <Bookmark className="h-5 w-5" />, href: "/saved" },
    { label: t('common.settings'), icon: <Settings className="h-5 w-5" />, href: "/settings" },
  ];

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:left-0 md:top-16 md:h-[calc(100vh-4rem)] md:border-r md:border-border md:bg-white md:overflow-y-auto">
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <a className="w-full">
              <Button
                variant="ghost"
                className="w-full justify-start text-base text-foreground hover:bg-secondary hover:text-primary"
              >
                {item.icon}
                <span className="ml-3">{item.label}</span>
                {item.badge && (
                  <span className="ml-auto bg-accent text-accent-foreground text-xs px-2 py-1 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Button>
            </a>
          </Link>
        ))}
      </nav>

      {/* Footer Section */}
      <div className="border-t border-border p-4 space-y-3">
        <p className="text-xs text-muted-foreground">© 2026 Myanmarecommerce</p>
        <div className="flex gap-2 flex-wrap text-xs text-muted-foreground">
          <a href="#" className="hover:text-primary">{t('footer.privacy')}</a>
          <a href="#" className="hover:text-primary">{t('footer.terms')}</a>
          <a href="#" className="hover:text-primary">{t('buttons.help')}</a>
        </div>
      </div>
    </aside>
  );
}
