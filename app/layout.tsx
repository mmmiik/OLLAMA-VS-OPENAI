import { Inter, Newsreader } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

/**
 * Títulos (cabecera, titulares, índice, letra capital): Newsreader, serif de
 * periódico. Variable con tamaño óptico (`opsz`): se ajusta sola a cada tamaño.
 */
const headline = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-headline",
})

/** Todo lo que no es título: texto, etiquetas, botones y pies (Inter). */
const texto = Inter({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-texto",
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
      className={cn("antialiased", headline.variable, texto.variable)}
    >
      <body>
        <ThemeProvider forcedTheme="light">{children}</ThemeProvider>
      </body>
    </html>
  )
}
