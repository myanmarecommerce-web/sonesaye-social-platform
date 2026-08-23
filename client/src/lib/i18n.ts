import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enTranslations from '../locales/en.json';
import myTranslations from '../locales/my.json';
import zhTranslations from '../locales/zh.json';
import { DEFAULT_LANGUAGE, FALLBACK_LANGUAGE, getEnabledLanguages } from './languages';

// Get saved language from localStorage or detect browser language
const getSavedLanguage = (): string => {
  const saved = localStorage.getItem('language');
  const enabledCodes = getEnabledLanguages().map((lang) => lang.code);
  
  if (saved && enabledCodes.includes(saved)) {
    return saved;
  }
  
  // Detect browser language
  const browserLang = navigator.language.split('-')[0];
  if (enabledCodes.includes(browserLang)) {
    return browserLang;
  }
  
  // Fallback to default language
  return DEFAULT_LANGUAGE;
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      my: { translation: myTranslations },
      zh: { translation: zhTranslations },
    },
    lng: getSavedLanguage(),
    fallbackLng: FALLBACK_LANGUAGE,
    interpolation: {
      escapeValue: false, // React already protects from XSS
    },
    react: {
      useSuspense: false, // Disable suspense for now
    },
  });

// Listen for language changes and update localStorage
i18n.on('languageChanged', (lng) => {
  localStorage.setItem('language', lng);
  document.documentElement.lang = lng;
  
  // Apply language-specific font classes if needed
  document.documentElement.classList.remove('myanmar-text', 'chinese-text');
  if (lng === 'my') {
    document.documentElement.classList.add('myanmar-text');
  } else if (lng === 'zh') {
    document.documentElement.classList.add('chinese-text');
  }
});

export default i18n;
