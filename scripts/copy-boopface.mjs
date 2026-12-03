/**
 * Copia BoopFace (versión completa, con skins) a public/vendor/boopface para
 * cargarlo en el navegador sin pasar por Turbopack: las skins se cargan con
 * import() de URLs que Turbopack no sabe empaquetar («Can't resolve <dynamic>»).
 * Se ejecuta solo antes de `npm run dev` y `npm run build` (predev / prebuild).
 */
import { cpSync, mkdirSync, rmSync } from "node:fs"

const from = "node_modules/boopface"
const to = "public/vendor/boopface"

rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
cpSync(`${from}/boopface.js`, `${to}/boopface.js`)
cpSync(`${from}/src`, `${to}/src`, { recursive: true })
cpSync(`${from}/LICENSE`, `${to}/LICENSE`)
console.log("BoopFace copiado a", to)
