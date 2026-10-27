/**
 * Generated from @thevent/ds/tokens.css (v1.0.1).
 * Run `pnpm --dir apps/native tokens:generate` after upgrading the package.
 */
export const theventTokens = {
  color: {
    neutralVoid: "#f7f4ef",
    neutralAsphaltDark: "#ede9e2",
    neutralAsphalt: "#e3ded6",
    neutralAsphaltMid: "#d8d2c9",
    neutralSurface: "#ccc6bc",
    neutralDivider: "#b8b1a7",
    neutralOutline: "#a09890",
    neutralBone: "#13131a",
    neutralBoneDim: "#2e2e38",
    neutralBoneMuted: "#5c5c68",
    neutralSmoke: "#7a7a86",
    brandPrimary: "#c02232",
    brandPrimaryBright: "#d42b3a",
    brandPrimaryDim: "#8c1d27",
    brandAccent: "#c87800",
    brandAccentDim: "#8a5200",
    feedbackSuccess: "#3a8c5c",
    feedbackInfo: "#2d72b8",
  },
  fontFamily: {
    display: "Cabinet Grotesk",
    body: "Manrope",
    mono: "IBM Plex Mono",
  },
  fontSize: { body: 16, small: 14, xs: 12, mono: 13 },
  space: { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 },
  radius: { sm: 2, md: 4, lg: 8, pill: 999 },
} as const;

export const semanticLightTokens = {
  background: theventTokens.color.neutralVoid,
  foreground: theventTokens.color.neutralBone,
  card: "#fffdf9",
  muted: theventTokens.color.neutralSmoke,
  mutedForeground: theventTokens.color.neutralBoneMuted,
  border: theventTokens.color.neutralDivider,
  accent: theventTokens.color.brandPrimary,
  accentForeground: "#ffffff",
  success: theventTokens.color.feedbackSuccess,
  successForeground: "#ffffff",
  warning: theventTokens.color.brandAccent,
  warningForeground: theventTokens.color.neutralBone,
  danger: theventTokens.color.brandPrimary,
  dangerForeground: "#ffffff",
  info: theventTokens.color.feedbackInfo,
  overlay: "rgba(19, 19, 26, 0.52)",
  textPrimary: theventTokens.color.neutralBone,
  textSecondary: theventTokens.color.neutralBoneDim,
  textTertiary: theventTokens.color.neutralBoneMuted,
  surface: "#ffffff",
  surfaceMuted: "#f4f5f6",
  borderSubtle: "#e7eaee",
  successStrong: "#13845c",
  warningStrong: "#96600e",
  dangerStrong: "#b52f42",
  successSurface: "#eefaf4",
  warningSurface: "#fff8eb",
  dangerSurface: "#fff1f3",
  successBorder: "#c9ead9",
  warningBorder: "#f0dfb9",
  dangerBorder: "#f3cbd1",
} as const;

export type TheventTokens = typeof theventTokens;
export type SemanticLightTokens = typeof semanticLightTokens;
