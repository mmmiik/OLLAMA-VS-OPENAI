/**
 * Accesorios de los avatares: chistera (OpenAI), monóculo (Mistral) y bigote y
 * pajarita (DeepSeek). BoopFace no tiene accesorios, así que se dibujan en SVG dentro de
 * su shadow DOM, en las mismas piezas que mueven la cabeza y los ojos, para que
 * los sigan al girar, botar y gesticular:
 *
 * - Vista 3D (la que usamos): la cabeza son capas dentro de `.view-3d`. La
 *   chistera y la pajarita van en la capa de la cara (`.layer.face`) y el
 *   monóculo en la del ojo derecho (`.layer.eyes` con ids `eye1-`).
 * - Vista plana: en `#headMotion` y `#rightEye` (por si 3D aún no ha cargado).
 *
 * Coordenadas del SVG de BoopFace (viewBox 240×240): la cabeza va de x=20 a
 * x=220 y de y=30 a y=210. Todo en negro y grises: encaja con el periódico y el
 * filtro que tiñe cada avatar (hue-rotate) no altera los grises.
 */
import type { Hablante } from "@/lib/mesa"

/**
 * Chistera ladeada, apoyada en el lado derecho de la cabeza: copa alta y
 * estrecha que se ensancha un poco arriba, tapa, cinta y ala corta con las
 * puntas levantadas. Brillo vertical de seda en la copa.
 */
const CHISTERA = `
<defs>
  <linearGradient id="tmt-copa" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#050505"/>
    <stop offset=".25" stop-color="#2b2b2b"/>
    <stop offset=".38" stop-color="#121212"/>
    <stop offset="1" stop-color="#050505"/>
  </linearGradient>
</defs>
<g transform="rotate(14 140 40)">
  <path d="M116 38 L113 -22 Q140 -26 167 -22 L164 38 Z" fill="url(#tmt-copa)"/>
  <ellipse cx="140" cy="-22" rx="27" ry="4.5" fill="#2a2a2a"/>
  <path d="M115.5 24 L164.5 24 L164 37 L116 37 Z" fill="#555"/>
  <path d="M115.5 24 L164.5 24" stroke="#777" stroke-width="1"/>
  <path d="M96 38 Q94 31 101 33 Q140 41 179 33 Q186 31 184 38 Q182 46 140 47 Q98 46 96 38 Z" fill="#0c0c0c"/>
  <path d="M101 35 Q140 43 179 35" fill="none" stroke="#3a3a3a" stroke-width="1.4"/>
</g>`

/**
 * Bigote de puntas retorcidas (manillar), cerca de la barbilla: bastante por
 * debajo de los ojos para que no lo pisen cuando miran hacia abajo.
 */
const BIGOTE = `
<g transform="translate(120 189) scale(1.1)">
  <path d="M0 -4 C-7 -12 -22 -13 -32 -5 C-38 0 -45 1 -50 -5 C-52 -10 -48 -15 -44 -13 C-47 -10 -45 -6 -41 -7 C-34 -8 -30 4 -18 6 C-9 7 -3 3 0 1 Z" fill="#141414"/>
  <path d="M0 -4 C7 -12 22 -13 32 -5 C38 0 45 1 50 -5 C52 -10 48 -15 44 -13 C47 -10 45 -6 41 -7 C34 -8 30 4 18 6 C9 7 3 3 0 1 Z" fill="#141414"/>
  <path d="M-6 -6 C-14 -10 -24 -9 -30 -4 M6 -6 C14 -10 24 -9 30 -4" fill="none" stroke="#4a4a4a" stroke-width="1.5" stroke-linecap="round"/>
</g>`

/** Monóculo con cadenita, centrado en (0,0): el centro del ojo. */
const MONOCULO = `
<path d="M27 25 C 40 60, 30 95, 55 120" fill="none" stroke="#3a3a3a" stroke-width="2.5" stroke-dasharray="4 3" stroke-linecap="round"/>
<circle cx="0" cy="0" r="36" fill="#ffffff" fill-opacity=".16" stroke="#141414" stroke-width="6"/>
<circle cx="0" cy="0" r="31" fill="none" stroke="#6a6a6a" stroke-width="1.5"/>
<path d="M-20 -20 A 28 28 0 0 1 8 -27" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`

/** Pajarita bajo la barbilla. */
const PAJARITA = `
<g transform="translate(120 221)">
  <path d="M-4 0 L-30 -14 Q-35 0 -30 14 Z" fill="#141414"/>
  <path d="M4 0 L30 -14 Q35 0 30 14 Z" fill="#141414"/>
  <path d="M-26 -8 L-10 -2 M-26 8 L-10 2 M26 -8 L10 -2 M26 8 L10 2" stroke="#4a4a4a" stroke-width="2" stroke-linecap="round"/>
  <rect x="-8" y="-8" width="16" height="16" rx="4" fill="#2a2a2a"/>
</g>`

type Accesorio = {
  /** En la cabeza (coordenadas 240×240) o en el ojo derecho (centrado en el ojo). */
  en: "cabeza" | "ojo"
  svg: string
  /** Oculta la antena (quedaría debajo del sombrero). */
  sinAntena?: boolean
}

export const ACCESORIOS: Record<Hablante, Accesorio> = {
  openai: { en: "cabeza", svg: CHISTERA, sinAntena: true },
  mistral: { en: "ojo", svg: MONOCULO },
  deepseek: { en: "cabeza", svg: BIGOTE + PAJARITA },
}

const SVG_NS = "http://www.w3.org/2000/svg"
const MARCA = "data-tmt-accesorio"

/** Añade el accesorio a `padre` si aún no lo tiene. */
function colgar(padre: Element, svg: string) {
  if (padre.querySelector(`:scope > [${MARCA}]`)) return
  const g = document.createElementNS(SVG_NS, "g")
  g.setAttribute(MARCA, "")
  g.innerHTML = svg
  padre.appendChild(g)
}

/**
 * Pone el accesorio de `hablante` en el avatar (si no lo tiene ya). Se puede
 * llamar muchas veces: si BoopFace reconstruye la cabeza, lo vuelve a poner.
 */
export function vestir(face: HTMLElement, hablante: Hablante) {
  const root = face.shadowRoot
  if (!root) return
  const acc = ACCESORIOS[hablante]

  // Vista plana
  if (!root.querySelector(`style[${MARCA}]`)) {
    const style = document.createElement("style")
    style.setAttribute(MARCA, "")
    style.textContent = acc.sinAntena ? "#antennaDot{display:none}" : ""
    root.appendChild(style)
  }
  const plano = root.querySelector(acc.en === "cabeza" ? "#headMotion" : "#rightEye")
  if (plano) colgar(plano, acc.svg)

  // Vista 3D
  const capas = root.querySelector(".view-3d")?.shadowRoot
  if (!capas) return
  if (acc.sinAntena) {
    const antena = capas.querySelector<HTMLElement>(".layer.antenna")
    if (antena) antena.style.visibility = "hidden"
  }
  if (acc.en === "cabeza") {
    const capa = capas.querySelector<HTMLElement>(".layer.face")
    const svg = capa?.querySelector<SVGSVGElement>("svg")
    if (!capa || !svg) return
    // La capa recorta lo que sale del avatar: el sombrero asoma por encima.
    capa.style.overflow = "visible"
    svg.style.overflow = "visible"
    colgar(svg, acc.svg)
    return
  }
  // El ojo derecho tiene su propia capa, que se mueve con la mirada; dentro,
  // el grupo `#eye1-rightEye` tiene el centro del ojo en (0,0).
  const ojo = capas.querySelector('.layer.eyes [id="eye1-rightEye"]')
  const capa = ojo?.closest<HTMLElement>(".layer")
  if (!ojo || !capa) return
  capa.style.overflow = "visible"
  capa.querySelector("svg")?.style.setProperty("overflow", "visible")
  colgar(ojo, acc.svg)
}
