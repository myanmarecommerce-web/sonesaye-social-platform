import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar } from "@/components/Avatar";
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
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  const { user } = useAuth();
  const [location] = useLocation();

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

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location.startsWith(href);
  };

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:left-0 md:top-16 md:h-[calc(100vh-4rem)] md:border-r md:border-gray-200 md:bg-white md:overflow-y-auto md:z-20">
      {/* Profile Section */}
      {user && (
        <div className="px-4 py-5 border-b border-gray-100">
          <Link href="/profile/me">
            <a className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group">
              <Avatar name={user.displayName || 'User'} src={user.avatar || undefined} size="md" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm truncate group-hover:text-blue-600 transition-colors">
                  {user.displayName || 'User'}
                </p>
                <p className="text-xs text-gray-500 truncate">@{user.username || 'user'}</p>
              </div>
            </a>
          </Link>
        </div>
      )}

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <a className="w-full block">
              <button
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 font-medium text-sm',
                  isActive(item.href)
                    ? 'bg-blue-50 text-blue-600 border border-blue-200'
                    : 'text-gray-700 hover:bg-gray-50 border border-transparent'
                )}
                aria-current={isActive(item.href) ? 'page' : undefined}
              >
                <span className={cn(
                  'flex-shrink-0 transition-colors',
                  isActive(item.href) ? 'text-blue-600' : 'text-gray-600 group-hover:text-gray-900'
                )}>
                  {item.icon}
                </span>
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span className="ml-auto bg-blue-600 text-white text-xs px-2.5 py-1 rounded-full font-semibold">
                    {item.badge}
                  </span>
                )}
              </button>
            </a>
          </Link>
        ))}
      </nav>

      {/* Footer Section */}
      <div className="border-t border-gray-100 p-4 space-y-3">
        <p className="text-xs text-gray-500">© 2026 Sonesaye. All rights reserved.</p>
        <div className="flex gap-3 flex-wrap text-xs text-gray-600">
          <a href="#" className="hover:text-blue-600 transition-colors font-medium">{t('footer.privacy')}</a>
          <span className="text-gray-300">•</span>
          <a href="#" className="hover:text-blue-600 transition-colors font-medium">{t('footer.terms')}</a>
          <span className="text-gray-300">•</span>
          <a href="#" className="hover:text-blue-600 transition-colors font-medium">{t('buttons.help')}</a>
        </div>
      </div>
    </aside>
  );
}
