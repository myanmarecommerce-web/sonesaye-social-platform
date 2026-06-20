import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

type Language = 'en' | 'my';

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const [language, setLanguage] = useState<Language>('en');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Get language from localStorage or browser preference
    const savedLanguage = localStorage.getItem('language') as Language | null;
    if (savedLanguage) {
      setLanguage(savedLanguage);
      applyLanguage(savedLanguage);
    } else {
      const browserLang = navigator.language.startsWith('my') ? 'my' : 'en';
      setLanguage(browserLang as Language);
      applyLanguage(browserLang as Language);
    }
  }, []);

  const applyLanguage = (lang: Language) => {
    // Store in localStorage
    localStorage.setItem('language', lang);
    
    // Apply language class to document
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'my' ? 'ltr' : 'ltr';
    
    // Apply Myanmar font class if needed
    if (lang === 'my') {
      document.documentElement.classList.add('myanmar-text');
    } else {
      document.documentElement.classList.remove('myanmar-text');
    }
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    applyLanguage(lang);
    setIsOpen(false);
  };

  const languageNames: Record<Language, { en: string; my: string }> = {
    en: { en: 'English', my: 'အင်္ဂလိပ်' },
    my: { en: 'Myanmar', my: 'မြန်မာ' },
  };

  return (
    <div className={cn('relative', className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-muted transition-colors"
        aria-label="Language selector"
        title="Change language"
      >
        <Globe size={20} />
        <span className="text-sm font-medium">{language.toUpperCase()}</span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-lg shadow-lg z-50 min-w-[120px]">
          {Object.entries(languageNames).map(([lang, names]) => (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang as Language)}
              className={cn(
                'w-full text-left px-4 py-2 text-sm transition-colors',
                language === lang
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'hover:bg-muted'
              )}
            >
              {names[language]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
