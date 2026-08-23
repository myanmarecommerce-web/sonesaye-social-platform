import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Avatar from "@/components/Avatar";
import { useTranslation } from "react-i18next";
import { Search, LogOut } from "lucide-react";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { NotificationCenter } from "@/components/NotificationCenter";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function SocialHeader() {
  const { t } = useTranslation();
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/">
          <a className="flex items-center gap-2 font-bold text-lg text-blue-600 hover:opacity-80 transition-opacity flex-shrink-0">
            <img 
              src="/manus-storage/1000023718_b6fea7f4.png" 
              alt="Sonesaye" 
              className="h-10 w-10 object-contain" 
              loading="lazy"
            />
            <span className="hidden sm:inline text-gray-900">Sonesaye</span>
          </a>
        </Link>

        {/* Search Bar - Desktop */}
        <div className="hidden md:flex flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              placeholder={t('common.search')}
              className="pl-10 pr-4 py-2 bg-gray-100 border-0 rounded-full focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all"
              aria-label={t('common.search')}
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-4 ml-auto">
          {/* Language Switcher */}
          <LanguageSwitcher />

          {isAuthenticated ? (
            <>
              {/* Notifications */}
              <div className="hidden sm:block">
                <NotificationCenter />
              </div>

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="rounded-full p-0 h-10 w-10 hover:bg-gray-100 transition-colors"
                    aria-label={t('profile.myProfile')}
                  >
                    <Avatar
                      name={user?.displayName || user?.username || "User"}
                      src={user?.avatar}
                      size="sm"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link href={`/profile/${user?.id}`}>
                      <a className="w-full cursor-pointer flex items-center gap-2">
                        {t('profile.myProfile')}
                      </a>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings">
                      <a className="w-full cursor-pointer flex items-center gap-2">
                        {t('common.settings')}
                      </a>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={logout} 
                    className="text-red-600 cursor-pointer flex items-center gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    {t('common.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-blue-600 text-white hover:bg-blue-700 transition-colors px-4 py-2 rounded-lg font-semibold"
            >
              {t('auth.signIn')}
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-3">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
          <Input
            placeholder={t('common.search')}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 border-0 rounded-full focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all"
            aria-label={t('common.search')}
          />
        </div>
      </div>
    </header>
  );
}
