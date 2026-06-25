import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enTranslations from '../locales/en.json';
import myTranslations from '../locales/my.json';

// Get saved language from localStorage or detect browser language
const getSavedLanguage = (): string => {
  const saved = localStorage.getItem('language');
  if (saved && (saved === 'en' || saved === 'my')) {
    return saved;
  }
  
  // Detect browser language
  const browserLang = navigator.language.startsWith('my') ? 'my' : 'en';
  return browserLang;
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      my: { translation: myTranslations },
    },
    lng: getSavedLanguage(),
    fallbackLng: 'en',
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
  
  // Apply Myanmar font class if needed
  if (lng === 'my') {
    document.documentElement.classList.add('myanmar-text');
  } else {
    document.documentElement.classList.remove('myanmar-text');
  }
});

export default i18n;
