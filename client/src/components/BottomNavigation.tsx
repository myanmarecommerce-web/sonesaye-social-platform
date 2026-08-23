import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { Home, ShoppingBag, MessageCircle, Bell, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
  badge?: number;
}

/**
 * @deprecated Use SonesayeChatBottomNavigation instead
 */
export const MessengerBottomNavigation = BottomNavigation;

export default function BottomNavigation() {
  const { t } = useTranslation();
  const [location, setLocation] = useLocation();

  const navItems: NavItem[] = [
    { id: 'home', label: t('navigation.home'), icon: <Home size={24} />, href: '/' },
    { id: 'marketplace', label: t('navigation.shop'), icon: <ShoppingBag size={24} />, href: '/marketplace' },
    { id: 'chat', label: t('navigation.chat'), icon: <MessageCircle size={24} />, href: '/sonesaye-chat', badge: 0 },
    { id: 'notifications', label: t('navigation.alerts'), icon: <Bell size={24} />, href: '/notifications', badge: 0 },
    { id: 'profile', label: t('navigation.profile'), icon: <User size={24} />, href: '/profile/me' },
  ];

  const isActive = (href: string) => {
    if (href === '/') return location === '/';
    return location.startsWith(href);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 md:hidden z-40 shadow-lg">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setLocation(item.href)}
            className={cn(
              'flex flex-col items-center justify-center w-full h-full gap-1 px-2 py-2 rounded-lg transition-all duration-200 relative group',
              isActive(item.href)
                ? 'text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            )}
            aria-label={item.label}
            title={item.label}
            aria-current={isActive(item.href) ? 'page' : undefined}
          >
            <span className={cn(
              'transition-colors',
              isActive(item.href) ? 'text-blue-600' : 'text-gray-600 group-hover:text-gray-900'
            )}>
              {item.icon}
            </span>
            <span className={cn(
              'text-xs font-semibold transition-colors',
              isActive(item.href) ? 'text-blue-600' : 'text-gray-600 group-hover:text-gray-900'
            )}>
              {item.label}
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
                {item.badge > 9 ? '9+' : item.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
