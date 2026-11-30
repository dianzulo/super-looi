import "@formatjs/intl-locale/polyfill.js";
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/zh.js";
import "@formatjs/intl-pluralrules/locale-data/es.js";
import i18next from "i18next";
import { pluginsEn, pluginsZh } from "./plugins-catalog";
import { extraEn, extraZh } from "./extra-catalog";
import { en, zh } from "./catalog";
import { runtimeEn, runtimeZh } from "./runtime-catalog";
import { es, extraEs, pluginsEs, runtimeEs } from "./es-catalog";

export type AppLocale = "zh-CN" | "en-US" | "es-CL";
export const APP_LOCALES: readonly AppLocale[] = ["zh-CN", "en-US", "es-CL"];
export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (APP_LOCALES as readonly string[]).includes(value);
}
export type LanguagePreference = "system" | AppLocale;
/** Locale for content that only ships in Chinese and English (plugins, home dashboard, Xiaomi pages). */
export type ContentLocale = "zh-CN" | "en-US";
export function contentLocale(locale: AppLocale): ContentLocale {
  return locale === "zh-CN" ? "zh-CN" : "en-US";
}
export type MessageKey = keyof typeof zh | keyof typeof runtimeZh | keyof typeof extraZh | keyof typeof pluginsZh | "taskCount";

export function resolveLocale(preference: LanguagePreference, systemLocale: string): AppLocale {
  if (preference !== "system") return preference;
  if (/^es(?:-|$)/i.test(systemLocale)) return "es-CL";
  return /^en(?:-|$)/i.test(systemLocale) ? "en-US" : "zh-CN";
}

const engine = i18next.createInstance();
void engine.init({
  initAsync: false,
  lng: "zh-CN",
  fallbackLng: { "es-CL": ["en-US"], default: ["zh-CN"] },
  resources: {
    "zh-CN": { translation: { ...zh, ...runtimeZh, ...extraZh, ...pluginsZh } },
    "en-US": { translation: { ...en, ...runtimeEn, ...extraEn, ...pluginsEn } },
    "es-CL": { translation: { ...es, ...runtimeEs, ...extraEs, ...pluginsEs } },
  },
  interpolation: { escapeValue: false },
});

// The single app store owns preference and system-locale reactivity.
let readLocale: () => AppLocale = () => "zh-CN";
export function bindLocale(reader: () => AppLocale): void { readLocale = reader; }
export function t(key: MessageKey, parameters?: Record<string, unknown>): string {
  return String(engine.t(key, { ...parameters, lng: readLocale() }));
}
export function formatDate(value: string | number | Date, options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(readLocale(), options).format(new Date(value));
}
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(readLocale()).format(value);
}

/** Runtime messages carry a stable identifier; user/model text remains untouched. */
export function translateMessage(value: string): string {
  if (!value.startsWith("@looi:")) return Object.hasOwn(extraZh, value) ? t(value as MessageKey) : value;
  const separator = value.indexOf("|");
  return separator < 0 ? t(value.slice(6) as MessageKey) : t(value.slice(6, separator) as MessageKey, JSON.parse(value.slice(separator + 1)));
}
