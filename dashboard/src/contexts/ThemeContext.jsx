import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}

const themes = {
  light: {
    name: "Light",
    description: "Clean light theme",
  },
  dark: {
    name: "Dark",
    description: "Comfortable dark theme",
  },
};

export function ThemeProvider({ children }) {
  const [currentTheme, setCurrentTheme] = useState(() => {
    const savedTheme = localStorage.getItem("app-theme");

    return savedTheme && themes[savedTheme] ? savedTheme : "light";
  });

  useEffect(() => {
    const root = document.documentElement;

    root.classList.toggle("dark", currentTheme === "dark");

    localStorage.setItem("app-theme", currentTheme);
  }, [currentTheme]);

  const switchTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
    }
  };

  const value = {
    currentTheme,
    themes,
    switchTheme,
    theme: themes[currentTheme],
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
