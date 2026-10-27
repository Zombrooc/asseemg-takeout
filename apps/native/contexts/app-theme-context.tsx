import type React from "react";
import { createContext, useContext, useMemo } from "react";
import { useUniwind } from "uniwind";

type AppThemeContextType = {
  currentTheme: string;
  isLight: boolean;
  isDark: boolean;
};

const AppThemeContext = createContext<AppThemeContextType | undefined>(undefined);

export const AppThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const { theme } = useUniwind();

  const isLight = useMemo(() => {
    return theme === "light";
  }, [theme]);

  const isDark = false;

  const value = useMemo(
    () => ({
      currentTheme: theme,
      isLight,
      isDark,
    }),
    [theme, isLight],
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
};

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return context;
}
