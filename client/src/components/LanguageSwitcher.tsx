import { useTranslation } from 'react-i18next';
import { getEnabledLanguages } from '@/lib/languages';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Globe } from 'lucide-react';

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const enabledLanguages = getEnabledLanguages();

  const currentLanguage = enabledLanguages.find((lang) => lang.code === i18n.language);

  const handleLanguageChange = (languageCode: string) => {
    i18n.changeLanguage(languageCode);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full p-0 h-10 w-10 hover:bg-gray-100 transition-colors"
          aria-label="Change language"
          title={`Current language: ${currentLanguage?.name}`}
        >
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            <span className="text-sm font-medium">{currentLanguage?.flag}</span>
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {enabledLanguages.map((language) => (
          <DropdownMenuItem
            key={language.code}
            onClick={() => handleLanguageChange(language.code)}
            className={`cursor-pointer flex items-center gap-3 ${
              i18n.language === language.code ? 'bg-blue-50' : ''
            }`}
            aria-current={i18n.language === language.code ? 'true' : 'false'}
          >
            <span className="text-lg">{language.flag}</span>
            <div className="flex flex-col flex-1">
              <span className={`font-medium ${i18n.language === language.code ? 'text-blue-600' : ''}`}>
                {language.name}
              </span>
              <span className="text-xs text-gray-500">{language.nativeName}</span>
            </div>
            {i18n.language === language.code && (
              <span className="text-blue-600 font-bold">✓</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default LanguageSwitcher;
