import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";

import { themeScript } from "@/components/theme/theme-toggle";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "NEXA — Conecte-se ao seu futuro",
    template: "%s · NEXA",
  },
  description:
    "A NEXA conecta estudantes, professores, empresas e universidades para transformar potencial em competências, projetos e oportunidades.",
  applicationName: "NEXA",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "NEXA",
    title: "NEXA — Conecte-se ao seu futuro",
    description:
      "Competências, projetos, portfólio e oportunidades verificadas em uma única plataforma acadêmica.",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fefeff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0918" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${instrumentSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink">
        <a href="#conteudo" className="skip-link">
          Pular para o conteúdo
        </a>
        {children}
      </body>
    </html>
  );
}
