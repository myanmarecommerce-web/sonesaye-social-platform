import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

type Language = 'en' | 'my';

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState<Language>((i18n.language as Language) || 'en');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setLanguage((i18n.language as Language) || 'en');
  }, [i18n.language]);

  const handleLanguageChange = (lang: Language) => {
    i18n.changeLanguage(lang);
    setLanguage(lang);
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
