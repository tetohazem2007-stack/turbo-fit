/**
 * White-Label Brand Configuration — Turbo Fit
 * -------------------------------------------
 * Change ANY value in this single file to re-skin the entire PWA for a new coach or academy.
 * All CSS custom properties, PDF headers, WhatsApp templates, and storage scoping read from here.
 */

export interface BrandConfig {
  /** Unique coach tenant identifier used to scope all localStorage / Firebase / Supabase records */
  coachId: string;
  /** Localized application name */
  appName: {
    ar: string;
    en: string;
  };
  /** Localized coach or brand owner name */
  coachName: {
    ar: string;
    en: string;
  };
  /** Short subtitle shown in header, install banner, and PDF exports */
  tagline: {
    ar: string;
    en: string;
  };
  /** Path to brand logo inside /public (SVG or PNG) */
  logoPath: string;
  /** Theme palette — injected as CSS variables onto :root */
  colors: {
    background: string;
    card: string;
    surface: string;
    border: string;
    primary: string;
    primaryHover: string;
    accent: string;
    text: string;
    textMuted: string;
  };
  /** Coach WhatsApp number in international format without '+' (Egypt starts with 20) */
  whatsappNumber: string;
  /** Optional social handle printed on PDF exports */
  socialHandle: string;
}

export const BRAND_CONFIG: BrandConfig = {
  coachId: 'turbo-fit-coach',
  appName: {
    ar: 'تيربو فيت',
    en: 'Turbo Fit',
  },
  coachName: {
    ar: 'كابتن تيربو فيت',
    en: 'Coach Turbo Fit',
  },
  tagline: {
    ar: 'تدريب أونلاين وتغذية ذكية بالماكروز',
    en: 'Online Coaching & Smart Macro Nutrition',
  },
  logoPath: '/turbo-fit-logo.png',
  colors: {
    background: '#09090B',
    card: '#141417',
    surface: '#1C1C21',
    border: '#26262C',
    primary: '#991B1B',
    primaryHover: '#7F1D1D',
    accent: '#7F1D1D',
    text: '#FFFFFF',
    textMuted: '#D4D4D8',
  },
  whatsappNumber: '201012345678',
  socialHandle: '@turbofit.eg',
};

/**
 * Injects BRAND_CONFIG colors into CSS custom properties on document.documentElement
 * so updating brand.ts re-themes the entire app instantaneously.
 */
export function applyBrandTheme(config: BrandConfig = BRAND_CONFIG): void {
  const root = document.documentElement;
  root.style.setProperty('--brand-bg', config.colors.background);
  root.style.setProperty('--brand-card', config.colors.card);
  root.style.setProperty('--brand-surface', config.colors.surface);
  root.style.setProperty('--brand-border', config.colors.border);
  root.style.setProperty('--brand-primary', config.colors.primary);
  root.style.setProperty('--brand-primary-hover', config.colors.primaryHover);
  root.style.setProperty('--brand-accent', config.colors.accent);
  root.style.setProperty('--brand-text', config.colors.text);
  root.style.setProperty('--brand-text-muted', config.colors.textMuted);

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', config.colors.background);
  }
}
