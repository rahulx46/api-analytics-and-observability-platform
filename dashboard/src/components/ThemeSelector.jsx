import { useTheme } from "@/contexts/ThemeContext";
import { Check, Moon, Sun } from "lucide-react";

const THEME_ICONS = {
  light: Sun,
  dark: Moon,
};

export function ThemeSelector() {
  const { currentTheme, themes, switchTheme } = useTheme();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Object.entries(themes).map(([themeKey, theme]) => {
          const isActive = currentTheme === themeKey;
          const Icon = THEME_ICONS[themeKey] ?? Moon;

          return (
            <button
              key={themeKey}
              type="button"
              onClick={() => switchTheme(themeKey)}
              aria-pressed={isActive}
              className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                isActive
                  ? "border-primary bg-accent"
                  : "border-border hover:bg-accent/50"
              }`}
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{theme.name}</span>

                  {isActive && (
                    <Check className="size-4 text-primary" aria-hidden="true" />
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  {theme.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
