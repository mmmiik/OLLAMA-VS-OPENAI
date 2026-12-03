import { Merriweather, Oswald } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

/** Titulares y cabecera, como en la portada de referencia. */
const display = Oswald({ subsets: ["latin"], variable: "--font-display" })

/** Texto de los artículos. */
const serif = Merriweather({
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-serif",
})

export const metadata = {
  title: "The Machine Times · Mesa de debate IA",
  description:
    "OpenAI y Mistral debaten una pregunta; DeepSeek, en local, modera. Cada IA tiene un avatar BoopFace que reacciona a lo que dice.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn("antialiased", display.variable, serif.variable)}
    >
      <body>
        <ThemeProvider forcedTheme="light">{children}</ThemeProvider>
      </body>
    </html>
  )
}
