import type { Metadata } from "next";
import { Cairo, Geist_Mono } from "next/font/google";
import { THEME_STORAGE_KEY, ThemeProvider } from "@/lib/theme/theme-provider";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "هيومان ريزينج | لوحة الإدارة V2",
    template: "%s | هيومان ريزينج V2",
  },
  description:
    "Human Raising Academy Admin V2 — بوابة الإدارة الموحدة متعددة الفروع والعملات",
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var key = ${JSON.stringify(THEME_STORAGE_KEY)};
    var saved = window.localStorage.getItem(key);
    var mode = saved === "light" || saved === "dark" ? saved : "dark";
    var root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(mode);
    root.dataset.theme = mode;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="dark"
      suppressHydrationWarning
      className={`${cairo.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-canvas text-text-primary selection:bg-primary/25 selection:text-text-primary">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
