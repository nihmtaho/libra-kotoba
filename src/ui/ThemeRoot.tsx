import { useEffect } from 'react';
import { useAtomValue } from 'jotai';
import { ThemeProvider } from 'styled-components';
import App from '../App';
import { themeModeAtom } from '../state/ui';
import { darkTheme, lightTheme } from '../theme';
import { GlobalStyle } from './GlobalStyle';

export function ThemeRoot() {
  const mode = useAtomValue(themeModeAtom);
  const theme = mode === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme.color.bg);
  }, [theme]);

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <App />
    </ThemeProvider>
  );
}
