import {
  DM_Sans,
  Lora,
  IBM_Plex_Mono,
} from "next/font/google";

// Map next/font variables to your global.css tokens:
// --font-sans  -> DM Sans, sans-serif
// --font-serif -> Lora, serif
// --font-mono  -> IBM Plex Mono, monospace

export const fontSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const fontSerif = Lora({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});

export const fontMono = IBM_Plex_Mono({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-mono",
    weight: "400"
});