/**
 * Lee el objeto JSON de la respuesta de un modelo pequeño (DeepSeek 8B), que a
 * veces se sale del formato. Primero lo intenta tal cual y, si no se puede, lo
 * repara antes de rendirse:
 *
 * - texto o bloque ```json alrededor del objeto;
 * - comillas tipográficas (“ ”) en lugar de comillas rectas;
 * - comillas dobles sin escapar dentro de un texto (copiadas del debate, p. ej.
 *   `"el Estado como "garante" del bienestar"`);
 * - saltos de línea literales dentro de un texto;
 * - comas sobrantes antes de `}` o `]`.
 *
 * Devuelve null si no hay ningún objeto legible.
 */
export function leerJsonTolerante(text: string): Record<string, unknown> | null {
  const bloque = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1]
  for (const fuente of bloque ? [bloque, text] : [text]) {
    const start = fuente.indexOf("{")
    const end = fuente.lastIndexOf("}")
    if (start < 0 || end <= start) continue
    const crudo = fuente.slice(start, end + 1)
    for (const candidato of [crudo, reparar(crudo)]) {
      try {
        const data: unknown = JSON.parse(candidato)
        if (typeof data === "object" && data !== null && !Array.isArray(data))
          return data as Record<string, unknown>
      } catch {
        // Se prueba la siguiente versión.
      }
    }
  }
  return null
}

/** Repara los fallos de formato más habituales (ver arriba). */
function reparar(json: string): string {
  const s = json.replace(/[“”„]/g, '"')
  let out = ""
  let dentro = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (!dentro) {
      if (c === '"') dentro = true
      out += c
      continue
    }
    if (c === "\\") {
      out += c + (s[i + 1] ?? "")
      i++
    } else if (c === '"') {
      // ¿Cierra el texto? Solo si lo siguiente (sin espacios) es estructura.
      const resto = s.slice(i + 1).trimStart()
      if (resto === "" || /^[,:}\]]/.test(resto)) {
        dentro = false
        out += c
      } else {
        out += '\\"'
      }
    } else if (c === "\n") {
      out += "\\n"
    } else if (c === "\r") {
      // Se descarta.
    } else {
      out += c
    }
  }
  return out.replace(/,\s*([}\]])/g, "$1")
}
