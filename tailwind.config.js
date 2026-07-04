/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Soft, sensory-friendly base palette
        paper: "#FAF9F7",
        card: "#FFFFFF",
        ink: "#2D2A32",
        muted: "#8A8794",
        line: "#EDEAE4",
        accent: "#7C6FDE",
        accentSoft: "#EAE6FB",
        done: "#4CAF8E",
        // Pastel task categories
        mint: "#BFE8D4",
        lavender: "#DCD3F2",
        peach: "#FFD9C7",
        sky: "#C7E3F5",
        butter: "#FBEFC3",
      },
    },
  },
  plugins: [],
};
