/**
 * Language Configuration
 * Centralized language definitions for Sonesaye
 */

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  direction: 'ltr' | 'rtl';
  enabled: boolean;
}

/**
 * Supported Languages
 * - enabled: true = currently supported
 * - enabled: false = prepared for future support
 */
export const LANGUAGES: Record<string, Language> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    direction: 'ltr',
    enabled: true,
  },
  my: {
    code: 'my',
    name: 'Myanmar',
    nativeName: 'မြန်မာ',
    flag: '🇲🇲',
    direction: 'ltr',
    enabled: true,
  },
  zh: {
    code: 'zh',
    name: 'Simplified Chinese',
    nativeName: '简体中文',
    flag: '🇨🇳',
    direction: 'ltr',
    enabled: true,
  },
  // Future languages (prepared but not yet enabled)
  th: {
    code: 'th',
    name: 'Thai',
    nativeName: 'ไทย',
    flag: '🇹🇭',
    direction: 'ltr',
    enabled: false,
  },
  vi: {
    code: 'vi',
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    flag: '🇻🇳',
    direction: 'ltr',
    enabled: false,
  },
  id: {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    flag: '🇮🇩',
    direction: 'ltr',
    enabled: false,
  },
  ms: {
    code: 'ms',
    name: 'Malay',
    nativeName: 'Bahasa Melayu',
    flag: '🇲🇾',
    direction: 'ltr',
    enabled: false,
  },
  tl: {
    code: 'tl',
    name: 'Filipino',
    nativeName: 'Tagalog',
    flag: '🇵🇭',
    direction: 'ltr',
    enabled: false,
  },
  km: {
    code: 'km',
    name: 'Khmer',
    nativeName: 'ខ្មែរ',
    flag: '🇰🇭',
    direction: 'ltr',
    enabled: false,
  },
  lo: {
    code: 'lo',
    name: 'Lao',
    nativeName: 'ລາວ',
    flag: '🇱🇦',
    direction: 'ltr',
    enabled: false,
  },
  ja: {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    flag: '🇯🇵',
    direction: 'ltr',
    enabled: false,
  },
  ko: {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    flag: '🇰🇷',
    direction: 'ltr',
    enabled: false,
  },
  es: {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    direction: 'ltr',
    enabled: false,
  },
  fr: {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    direction: 'ltr',
    enabled: false,
  },
  de: {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    direction: 'ltr',
    enabled: false,
  },
};

/**
 * Get all enabled languages
 */
export const getEnabledLanguages = (): Language[] => {
  return Object.values(LANGUAGES).filter((lang) => lang.enabled);
};

/**
 * Get all languages (enabled and future)
 */
export const getAllLanguages = (): Language[] => {
  return Object.values(LANGUAGES);
};

/**
 * Get language by code
 */
export const getLanguage = (code: string): Language | undefined => {
  return LANGUAGES[code];
};

/**
 * Check if language is enabled
 */
export const isLanguageEnabled = (code: string): boolean => {
  const lang = LANGUAGES[code];
  return lang ? lang.enabled : false;
};

/**
 * Default language
 */
export const DEFAULT_LANGUAGE = 'en';

/**
 * Fallback language
 */
export const FALLBACK_LANGUAGE = 'en';
