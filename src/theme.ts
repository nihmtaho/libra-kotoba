export interface ThemeColors {
  bg: string;
  bg2: string;
  panel: string;
  panel2: string;
  panel3: string;
  ink: string;
  ink2: string;
  muted: string;
  faint: string;
  line: string;
  line2: string;
  clay: string;
  clayHi: string;
  clayBg: string;
  clayLine: string;
  mint: string;
  mintBg: string;
  mintLine: string;
  amber: string;
  amberBg: string;
  amberLine: string;
  blue: string;
  blueBg: string;
  blueLine: string;
  shu: string;
  shuBg: string;
  shuLine: string;
  onAccent: string;
  overlay: string;
  glass: string;
  texture: string;
  glow: string;
  seal: string;
  sealLine: string;
}

const font = {
  mono: 'ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
  sans: '"Be Vietnam Pro", "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, "Hiragino Sans", sans-serif',
  serif: '"Newsreader", "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  jp: '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Songti SC", "Noto Serif JP", serif',
} as const;

const radius = {
  sm: '2px',
  md: '4px',
  button: '3px',
  card: '6px',
  lg: '8px',
  sheet: '12px',
  pill: '99px',
} as const;

const space = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  6: '24px',
  8: '32px',
} as const;

const layout = {
  rail: '244px',
  railNarrow: '222px',
  mainMax: '1240px',
} as const;

const ease = 'cubic-bezier(.2,.7,.2,1)';

const duration = {
  micro: '140ms',
  base: '200ms',
  overlay: '280ms',
  flip: '600ms',
} as const;

export interface Theme {
  color: ThemeColors;
  font: typeof font;
  radius: typeof radius;
  space: typeof space;
  layout: typeof layout;
  ease: string;
  duration: typeof duration;
  scheme: 'dark' | 'light';
  shadow: {
    card: string;
    dialog: string;
  };
}

const darkColors: ThemeColors = {
  bg: '#0c0b09',
  bg2: '#0e0d0a',
  panel: '#15120e',
  panel2: '#1a1611',
  panel3: '#211c15',
  ink: '#ede3ce',
  ink2: '#cfc3ab',
  muted: '#988b74',
  faint: '#6d6353',
  line: 'rgba(237,227,206,.12)',
  line2: 'rgba(237,227,206,.22)',
  clay: '#c9a15c',
  clayHi: '#e3c082',
  clayBg: 'rgba(201,161,92,.10)',
  clayLine: 'rgba(201,161,92,.44)',
  mint: '#a3b18a',
  mintBg: 'rgba(163,177,138,.10)',
  mintLine: 'rgba(163,177,138,.28)',
  amber: '#c98a4b',
  amberBg: 'rgba(201,138,75,.11)',
  amberLine: 'rgba(201,138,75,.28)',
  blue: '#93a8b8',
  blueBg: 'rgba(147,168,184,.09)',
  blueLine: 'rgba(147,168,184,.26)',
  shu: '#d96c58',
  shuBg: 'rgba(217,108,88,.12)',
  shuLine: 'rgba(217,108,88,.30)',
  onAccent: '#1a1209',
  overlay: 'rgba(0,0,0,.62)',
  glass: 'rgba(12,11,9,.94)',
  texture: 'rgba(237,227,206,.016)',
  glow: 'rgba(201,161,92,.07)',
  seal: '#c75b49',
  sealLine: 'rgba(199,91,73,.58)',
};

const lightColors: ThemeColors = {
  bg: '#f1e9d8',
  bg2: '#ece2cf',
  panel: '#f7f0e1',
  panel2: '#efe5d2',
  panel3: '#e7dbc4',
  ink: '#211d15',
  ink2: '#4b4335',
  muted: '#776b56',
  faint: '#9b8d76',
  line: 'rgba(33,29,21,.14)',
  line2: 'rgba(33,29,21,.28)',
  clay: '#8a5a20',
  clayHi: '#6d4616',
  clayBg: 'rgba(138,90,32,.10)',
  clayLine: 'rgba(138,90,32,.40)',
  mint: '#5c6d43',
  mintBg: 'rgba(92,109,67,.10)',
  mintLine: 'rgba(92,109,67,.30)',
  amber: '#8b5520',
  amberBg: 'rgba(139,85,32,.10)',
  amberLine: 'rgba(139,85,32,.30)',
  blue: '#4e6475',
  blueBg: 'rgba(78,100,117,.09)',
  blueLine: 'rgba(78,100,117,.30)',
  shu: '#a84434',
  shuBg: 'rgba(168,68,52,.10)',
  shuLine: 'rgba(168,68,52,.32)',
  onAccent: '#fbf4e4',
  overlay: 'rgba(33,29,21,.42)',
  glass: 'rgba(241,233,216,.92)',
  texture: 'rgba(33,29,21,.022)',
  glow: 'rgba(138,90,32,.07)',
  seal: '#a84434',
  sealLine: 'rgba(168,68,52,.48)',
};

export const darkTheme: Theme = {
  color: darkColors,
  font,
  radius,
  space,
  layout,
  ease,
  duration,
  scheme: 'dark',
  shadow: {
    card: '0 12px 32px rgba(0,0,0,.34)',
    dialog: '0 28px 90px rgba(0,0,0,.62)',
  },
};

export const lightTheme: Theme = {
  color: lightColors,
  font,
  radius,
  space,
  layout,
  ease,
  duration,
  scheme: 'light',
  shadow: {
    card: '0 12px 32px rgba(74,54,24,.10)',
    dialog: '0 28px 90px rgba(74,54,24,.22)',
  },
};
