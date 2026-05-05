export type SiteThemeId =
  | "sage"
  | "ocean"
  | "sunset"
  | "slate"
  | "familyGlow";

export type SiteThemePreset = {
  id: SiteThemeId;
  label: string;
  description: string;
  swatches: [string, string, string];
};

export type SitePalette = {
  background: string;
  surface: string;
  surfaceMuted: string;

  brand: string;
  brandStrong: string;
  brandSoft: string;
  brandContrast: string;

  accent: string;

  text: string;
  textMuted: string;
  textSoft: string;

  border: string;
  borderStrong: string;

  shadow: string;
  danger: string;

  card: string;
  cardMuted: string;
  cardBorder: string;
  cardText: string;
  cardIcon: string;
};

export const DEFAULT_SITE_THEME: SiteThemeId = "sage";

export const SITE_THEME_STORAGE_KEY = "votege.site-theme";

export const SITE_THEME_PRESETS: SiteThemePreset[] = [
  {
    id: "sage",
    label: "Sage Canvas",
    description: "Olive, parchment, and soft gold.",
    swatches: ["#5F673D", "#B88C2A", "#F3F1E8"],
  },
  {
    id: "ocean",
    label: "Ocean Ledger",
    description: "Teal, sea-glass, and cool mist.",
    swatches: ["#1F6F78", "#4F9DA6", "#EAF4F5"],
  },
  {
    id: "sunset",
    label: "Sunset Ledger",
    description: "Clay, amber, and warm sand.",
    swatches: ["#A65A3A", "#D28B36", "#F8EFE6"],
  },
  {
    id: "slate",
    label: "Slate Signal",
    description: "Ink blue, steel, and cloud.",
    swatches: ["#425C78", "#7A94B0", "#EEF3F7"],
  },
  {
    id: "familyGlow",
    label: "Family Glow",
    description: "Warm ivory, honey brass, and softened clay.",
    swatches: ["#FFF8EF", "#D4A13A", "#C97C5A"],
  },
];

export function isSiteThemeId(value: string): value is SiteThemeId {
  return SITE_THEME_PRESETS.some((preset) => preset.id === value);
}

export function getSiteThemePreset(theme: SiteThemeId) {
  return (
    SITE_THEME_PRESETS.find((preset) => preset.id === theme) ??
    SITE_THEME_PRESETS[0]
  );
}

export function resolvePalette(theme: SiteThemeId): SitePalette {
  switch (theme) {
    case "ocean":
      return {
        background: "#EAF4F5",
        surface: "#FFFFFF",
        surfaceMuted: "#D9EFF1",

        brand: "#4F9DA6",
        brandStrong: "#1F6F78",
        brandSoft: "#CBE8EB",
        brandContrast: "#FFFFFF",

        accent: "#6FC7CE",

        text: "#102A2F",
        textMuted: "#526C72",
        textSoft: "#7E989E",

        border: "#C6DEE2",
        borderStrong: "#9EC5CB",

        shadow: "#000000",
        danger: "#E25555",

        card: "#1F6F78",
        cardMuted: "#2D818B",
        cardBorder: "rgba(255,255,255,0.16)",
        cardText: "#FFFFFF",
        cardIcon: "#FFFFFF",
      };

    case "sunset":
      return {
        background: "#F8EFE6",
        surface: "#FFF9F3",
        surfaceMuted: "#F2DCCB",

        brand: "#D28B36",
        brandStrong: "#A65A3A",
        brandSoft: "#F4D4B7",
        brandContrast: "#FFFFFF",

        accent: "#E58C5B",

        text: "#2C1B14",
        textMuted: "#7A5D50",
        textSoft: "#A58C80",

        border: "#E8CBB8",
        borderStrong: "#D9AA88",

        shadow: "#000000",
        danger: "#D94C4C",

        card: "#A65A3A",
        cardMuted: "#B86745",
        cardBorder: "rgba(255,255,255,0.16)",
        cardText: "#FFFFFF",
        cardIcon: "#FFFFFF",
      };

    case "slate":
      return {
        background: "#EEF3F7",
        surface: "#FFFFFF",
        surfaceMuted: "#DDE7EF",

        brand: "#7A94B0",
        brandStrong: "#425C78",
        brandSoft: "#CFDBE6",
        brandContrast: "#FFFFFF",

        accent: "#5E7D9C",

        text: "#14202D",
        textMuted: "#526273",
        textSoft: "#8493A2",

        border: "#D2DEE8",
        borderStrong: "#AFC0D0",

        shadow: "#000000",
        danger: "#E25555",

        card: "#425C78",
        cardMuted: "#526E8B",
        cardBorder: "rgba(255,255,255,0.16)",
        cardText: "#FFFFFF",
        cardIcon: "#FFFFFF",
      };

    case "familyGlow":
      return {
        background: "#FFF8EF",
        surface: "#FFFDF9",
        surfaceMuted: "#F8EEDD",

        brand: "#D4A13A",
        brandStrong: "#8A6228",
        brandSoft: "#F5E4B6",
        brandContrast: "#FFF9F0",

        accent: "#C97C5A",

        text: "#2A2117",
        textMuted: "#736553",
        textSoft: "#A09080",

        border: "#E9D4A6",
        borderStrong: "#D6B676",

        shadow: "#000000",
        danger: "#E25555",

        card: "#8A6228",
        cardMuted: "#A07333",
        cardBorder: "rgba(42,33,23,0.1)",
        cardText: "#FFF9F0",
        cardIcon: "#FFF9F0",
      };

    case "sage":
    default:
      return {
        background: "#F3F1E8",
        surface: "#FFFFFF",
        surfaceMuted: "#EAE7DA",

        brand: "#B88C2A",
        brandStrong: "#5F673D",
        brandSoft: "#DDD6B2",
        brandContrast: "#FFFFFF",

        accent: "#B88C2A",

        text: "#1E1E1A",
        textMuted: "#6E6A5E",
        textSoft: "#9A9487",

        border: "#DDD8C8",
        borderStrong: "#C8BEA8",

        shadow: "#000000",
        danger: "#E25555",

        card: "#5F673D",
        cardMuted: "#6E7749",
        cardBorder: "rgba(255,255,255,0.14)",
        cardText: "#FFFFFF",
        cardIcon: "#FFFFFF",
      };
  }
}

export function resolveThemedCard(theme: SiteThemeId) {
  const palette = resolvePalette(theme);

  return {
    backgroundColor: palette.card,
    borderColor: palette.cardBorder,
    color: palette.cardText,
    iconColor: palette.cardIcon,
    shadowColor: palette.shadow,
  };
}
