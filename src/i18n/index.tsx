import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

import { en } from './en';
import { th, type TranslationKey } from './th';

export type Lang = 'th' | 'en';

const DICTIONARIES: Record<Lang, Record<TranslationKey, string>> = { th, en };
const LANG_KEY = 'fitcoach.lang.v1';

export type TranslateParams = Record<string, string | number>;
export type Translate = (key: TranslationKey, params?: TranslateParams) => string;

/** Replaces `{name}` placeholders. Unknown placeholders are left untouched. */
function interpolate(template: string, params?: TranslateParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Thai device → Thai app; anything else falls back to English. */
function detectLang(): Lang {
  try {
    const code = Localization.getLocales()[0]?.languageCode;
    return code === 'th' ? 'th' : 'en';
  } catch {
    return 'th';
  }
}

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translate;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(LANG_KEY).then((stored) => {
      if (!cancelled && (stored === 'th' || stored === 'en')) setLangState(stored);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    void AsyncStorage.setItem(LANG_KEY, next);
  }, []);

  const t = useCallback<Translate>(
    (key, params) => interpolate(DICTIONARIES[lang][key] ?? key, params),
    [lang],
  );

  const value = useMemo<I18nValue>(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export function useT(): Translate {
  return useI18n().t;
}

export function useLang(): Lang {
  return useI18n().lang;
}

/**
 * Content that came from a preset carries a translation key; content the user
 * typed does not. Falls back to the stored text whenever the key is missing or
 * unknown, so custom exercises and notes always show exactly what was entered.
 */
export function contentText(
  t: Translate,
  key: string | undefined,
  stored: string,
  params?: TranslateParams,
): string {
  if (!key) return stored;
  if (!(key in th)) return stored;
  return t(key as TranslationKey, params);
}

/** Hook form of {@link contentText} for use directly inside components. */
export function useContentText(): (
  key: string | undefined,
  stored: string,
  params?: TranslateParams,
) => string {
  const t = useT();
  return useCallback(
    (key, stored, params) => contentText(t, key, stored, params),
    [t],
  );
}

export type { TranslationKey };
