/**
 * MR. ZAIN — Formatting Utilities
 * EGP currency formatting, safe HTML escaping, localized field selectors, and color swatches.
 */

export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function parsePhoneNumbers(value) {
  if (typeof value !== "string") return [];
  return value
    .split(/[\r\n,;]+/)
    .map((number) => number.trim())
    .filter(Boolean)
    .map((number) => ({ number, digits: number.replace(/\D/g, "") }))
    .filter((entry) => entry.digits.length > 0);
}

export function formatPriceEGP(amount, lang = "en") {
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) return "";

  const formattedNumber = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numeric);

  return lang === "ar" ? `${formattedNumber} ج.م` : `${formattedNumber} EGP`;
}

export function pickLocalized(record, baseKey, lang = "en") {
  if (!record || typeof record !== "object") return "";
  const primary = record[`${baseKey}_${lang}`];
  if (typeof primary === "string" && primary.trim() !== "") return primary;
  const fallback = record[`${baseKey}_en`] ?? record[baseKey];
  return typeof fallback === "string" ? fallback : "";
}

const COLOR_MAP = {
  "jet black": { hex: "#0A0A0A", ar: "أسود فاحم" },
  black: { hex: "#0A0A0A", ar: "أسود" },
  ivory: { hex: "#F5F2EA", ar: "عاجي" },
  "off white": { hex: "#F5F2EA", ar: "أوف وايت" },
  white: { hex: "#FFFFFF", ar: "أبيض" },
  stone: { hex: "#C8C1B4", ar: "حجري" },
  sand: { hex: "#D6CBB8", ar: "رملي" },
  beige: { hex: "#D9CEBE", ar: "بيج" },
  camel: { hex: "#B58D59", ar: "كاميل" },
  charcoal: { hex: "#383838", ar: "رمادي فحمي" },
  "heather grey": { hex: "#8A8A88", ar: "رمادي فاتح" },
  grey: { hex: "#777777", ar: "رمادي" },
  gray: { hex: "#777777", ar: "رمادي" },
  olive: { hex: "#4D533C", ar: "زيتوني" },
  navy: { hex: "#1B263B", ar: "كحلي" },
  brown: { hex: "#4A3728", ar: "بني" },
  espresso: { hex: "#3B2820", ar: "بني داكن" },
  "royal gold": { hex: "#D4A13A", ar: "ذهبي ملكي" },
  gold: { hex: "#D4A13A", ar: "ذهبي" },
};

export const COLOR_OPTIONS = Object.entries(COLOR_MAP)
  .filter(([name]) => name !== "gray")
  .map(([name, meta]) => ({
    value: name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
    name_ar: meta.ar,
  }));

const CSS_COLOR_HEX_CACHE = new Map();
const ENGLISH_COLOR_NAMES = new Map();
const ARABIC_COLOR_NAMES = new Map();
const COLOR_NAME_PAIRS_STORAGE_KEY = "mrZainAdminColorNamePairs";

function loadColorNamePairs() {
  if (typeof localStorage === "undefined") return;
  try {
    const stored = JSON.parse(localStorage.getItem(COLOR_NAME_PAIRS_STORAGE_KEY) || "{}");
    Object.entries(stored).forEach(([english, arabic]) => {
      if (typeof english === "string" && typeof arabic === "string") {
        ENGLISH_COLOR_NAMES.set(english.toLowerCase(), arabic);
        ARABIC_COLOR_NAMES.set(arabic.toLowerCase(), english);
      }
    });
  } catch {
    return;
  }
}

export function registerColorNamePair(english, arabic) {
  if (typeof english !== "string" || typeof arabic !== "string") return;
  const englishName = english.trim().replace(/\s+/g, " ");
  const arabicName = arabic.trim().replace(/\s+/g, " ");
  if (!englishName || !arabicName) return;

  ENGLISH_COLOR_NAMES.set(englishName.toLowerCase(), arabicName);
  ARABIC_COLOR_NAMES.set(arabicName.toLowerCase(), englishName);

  if (typeof localStorage !== "undefined") {
    try {
      const stored = JSON.parse(localStorage.getItem(COLOR_NAME_PAIRS_STORAGE_KEY) || "{}");
      stored[englishName] = arabicName;
      localStorage.setItem(COLOR_NAME_PAIRS_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      return;
    }
  }
}

loadColorNamePairs();

export function cssColorToHex(name) {
  if (typeof name !== "string") return null;
  const key = name.toLowerCase().replace(/\s+/g, "");
  if (!key) return null;
  if (CSS_COLOR_HEX_CACHE.has(key)) return CSS_COLOR_HEX_CACHE.get(key);

  if (typeof window === "undefined" || typeof document === "undefined") return null;

  try {
    const style = new Option().style;
    style.color = key;
    if (!style.color) {
      CSS_COLOR_HEX_CACHE.set(key, null);
      return null;
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      CSS_COLOR_HEX_CACHE.set(key, null);
      return null;
    }
    context.fillStyle = key;
    const resolved = context.fillStyle;
    if (typeof resolved !== "string" || !/^#[0-9a-f]{6}$/i.test(resolved)) {
      CSS_COLOR_HEX_CACHE.set(key, null);
      return null;
    }

    CSS_COLOR_HEX_CACHE.set(key, resolved);
    return resolved;
  } catch {
    CSS_COLOR_HEX_CACHE.set(key, null);
    return null;
  }
}

export function resolveColorMeta(colorName) {
  const raw = typeof colorName === "string" ? colorName.trim() : "";
  const normalized = raw.toLowerCase();
  const pairedArabic = ENGLISH_COLOR_NAMES.get(normalized);
  const pairedEnglish = ARABIC_COLOR_NAMES.get(normalized);
  if (pairedArabic || pairedEnglish) {
    return {
      name_en: pairedEnglish || raw,
      name_ar: pairedArabic || raw,
      hex: cssColorToHex(pairedEnglish || raw) || "#777777",
    };
  }
  let matched = COLOR_MAP[normalized];

  if (!matched) {
    const canonicalMatch = Object.entries(COLOR_MAP).find(([name, meta]) => {
      const titleCaseName = name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
      return (
        titleCaseName.toLowerCase() === normalized ||
        String(meta.ar).toLowerCase() === normalized
      );
    });
    if (canonicalMatch) {
      const [name, meta] = canonicalMatch;
      matched = meta;
      return {
        name_en: name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
        name_ar: meta.ar,
        hex: meta.hex,
      };
    }
  }

  return {
    name_en: raw,
    name_ar: matched?.ar || raw,
    hex: matched?.hex || cssColorToHex(raw) || "#777777",
  };
}
