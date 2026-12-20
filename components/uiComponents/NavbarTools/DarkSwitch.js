import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import React, { useState, useEffect } from "react";
import { useTheme } from "next-themes";

const ThemeChanger = () => {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  // When mounted on client, now we can show the UI
  useEffect(() => {

    setMounted(true);
    if (theme != "system")
      return;
    setTheme(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  }, []);

  // 掛載前主題未知，先渲染同尺寸佔位，避免按鈕出現時擠動導航欄
  if (!mounted) {
    return <span className="block h-10 w-10" aria-hidden="true" />;
  }

  const isDark = theme === "dark";
  const ThemeIcon = isDark ? MoonIcon : SunIcon;
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="site-icon-link flex h-10 w-10 items-center justify-center text-amber-600 dark:text-indigo-300"
    >
      <span className="sr-only">{isDark ? "Light Mode" : "Dark Mode"}</span>
      <ThemeIcon aria-hidden="true" weight="duotone" size={24} />
    </button>
  );
};

export default ThemeChanger;
