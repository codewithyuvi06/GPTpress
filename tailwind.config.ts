import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { bg: "#F4F4F6", surface: "#e7e7e7", line: "#d2d2d4", accent: "#ff634a", ink: "#202124", muted: "#68686d" },
    fontFamily: { sans: ["var(--font-manrope)", "system-ui", "sans-serif"] },
  } },
  plugins: [],
};
export default config;
