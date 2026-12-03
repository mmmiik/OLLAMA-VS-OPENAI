# Contexto del proyecto — The Machine Times (Mesa de debate IA)

Este documento sirve para retomar el proyecto desde cualquier ordenador, tú o una sesión de IA.
Resume en qué punto está, por qué se tomaron las decisiones y qué falta. El README es la
documentación de entrega; este archivo es la memoria de trabajo.

> **Para la sesión de IA que lea esto:** cuando el usuario pida que le leas la información o
> que le digas qué quería hacer, empieza por la sección **0. LO SIGUIENTE**, y dile
> explícitamente que **lo importante a continuación es seguir trabajando la estética del sitio**.

---

## 0. LO SIGUIENTE (prioridad del usuario, 3 dic 2026)

**Lo importante a continuación es seguir trabajando la estética del sitio.** Lo que quiere el
usuario, con sus palabras resumidas:

1. **Todo un poco más oscuro.** Ahora el papel es muy claro (`#f6f4ef`) y el fondo es un velo
   crema sobre el vídeo. Quiere un ambiente general más oscuro (papel más envejecido/tostado,
   fondo más oscuro, sombras más profundas), sin perder legibilidad.
2. **Un periódico más realista:** que casi no haya apartados aparte de los de las IAs. Hoy hay
   bastante «interfaz web» (franja superior con botones, nav de secciones, textos de ayuda,
   rejilla «Las intervenciones», bloque «Opinión», columna de índice…). La idea es que parezca
   un periódico de verdad, donde casi todo el contenido son las IAs y su debate.
3. **Que todo se mueva como los diarios de Harry Potter** (El Profeta): fotos que se mueven
   dentro de su marco, titulares y texto que aparecen como tinta, elementos «vivos» en la
   página. Respetando `prefers-reduced-motion`.
4. **En general, más detalle:** acabados de periódico real (texturas, filetes, ornamentos,
   tipografía más cuidada, pies de foto, columnas de texto, etc.).

Recordatorio de cómo trabaja el usuario: **hacer solo lo que pide**, proponer ideas de diseño
antes de cambiar mucho y, si hay dudas, entrar en modo plan y preguntar. No rehacer el diseño
por iniciativa propia (ya pasó una vez y lo rechazó).

Después (o en paralelo, si el usuario lo pide) queda **la fase 3**: conectar el debate real
(ver sección 7).

---

## 1. Datos básicos

- **Repositorio:** https://github.com/mmmiik/OLLAMA-VS-OPENAI, rama `main`.
- **Despliegue:** https://ollama-vs-openai-five.vercel.app. Vercel redespliega solo al hacer
  push. **La entrega es el enlace de Vercel.**
- **Stack:** Next.js 16.4 (App Router), React 19.3, Tailwind 4, TypeScript, lucide-react,
  BoopFace 0.9.2.
- **Windows y PowerShell 5.1:** usar `npm.cmd` / `npx.cmd` (la política de ejecución bloquea
  `npm.ps1`). No existe `&&`; se encadena con `;`.

> ⚠️ **Antes de tocar código:** según `AGENTS.md`, esta versión de Next.js no coincide con lo
> que la mayoría de modelos conoce. Consulta `node_modules/next/dist/docs/`.

## 2. Historial de entregas

| Entrega | Qué se pedía | Estado |
|---|---|---|
| Primera versión | Debate entre IAs en una tarjeta de chat | Entregada |
| 0613 | `/api/debate`, síntesis de DeepSeek, personalidades, navegación por turnos | Entregada |
| **0614 (actual)** | Avatares BoopFace con expresiones, prueba de las 28 expresiones, fondo + tarjeta neumórfica | Backend hecho; UI del periódico hecha con datos de ejemplo; **falta conectar el debate real y la estética final** |

### Lo que pide la entrega 0614
- **Tres avatares BoopFace** (OpenAI, Mistral, DeepSeek con la etiqueta «Moderadora»), cada uno
  con identidad propia y un estilo común.
- **Cada modelo devuelve `{texto, expresion}`.** El servidor valida contra el catálogo de 28;
  si falta o es inválida → `idle`, **conservando el texto**. El servidor añade `modelo` y
  `personalidad`.
- **El cliente reproduce** `avatar.play(turno.expresion)` en el avatar correcto al avanzar y
  al retroceder.
- **Modo de prueba** con un turno por expresión (28), con la misma lógica de reproducción.
- **Fondo** coherente con una tarjeta neumórfica que domina la página; legible en pantalla
  estrecha; con movimiento reducido el hablante se identifica sin animación.
- **Rúbrica «Excelente»:** además, que un valor inválido lleve a reposo sin perder el texto.

## 3. Decisiones de diseño tomadas (con el usuario)

- El div de 1268 px es **un periódico «clean»**, 1:1 con la referencia
  `media/img/d519730d1fef5d2cfca9fcbd64657413.jpg` (The Fox Newspaper), con toques
  neumórficos sutiles. Cabecera: **THE MACHINE TIMES**. La inspiración original del usuario
  eran **los diarios de Harry Potter**.
- **Portada en tres columnas:** izquierda = índice de turnos; centro = foto grande con
  **OpenAI y Mistral cara a cara**, la pregunta como titular, el artículo y los controles;
  derecha = **DeepSeek Moderadora**.
- **Configuración en la propia portada:** el titular es un campo hundido; la personalidad se
  elige bajo cada foto.
- **Botón «Edición especial · 28 expresiones»** donde la referencia tiene SUBSCRIBE.
- La expresión de DeepSeek se valida en el servidor con **`/api/moderacion`**.
- **Blanco y negro; el color solo lo llevan las IAs** (OpenAI ámbar `#f5a524`, Mistral azul
  `#3ba7f0`, DeepSeek verde `#22b884`).
- Secciones bajo la portada: **LAS INTERVENCIONES** (rejilla) y **OPINIÓN** (bloque negro).
  *(Ojo: el usuario ahora quiere menos apartados; ver sección 0.)*
- **Fondo:** vídeo de páginas de libro (`public/video/fondo.webm` / `.mp4`), a pantalla
  completa, fijo, con blur, en bucle de ida y vuelta a 0,75×. Encima, un velo del tono del
  papel para bajar el contraste. El periódico tiene grano, sombra en los bordes y dos hojas
  debajo que asoman (ocultas en móvil).

## 4. Arquitectura

```
Navegador ──POST /api/turnos──▶ Servidor (Vercel o local)
   │                              ├─ OpenAI   (OPENAI_API_KEY)   modo JSON
   │◀── NDJSON, un turno por línea┘─ Mistral  (MISTRAL_API_KEY)  modo JSON
   │
   ├──POST http://localhost:11434/api/chat ──▶ Ollama en el PC del usuario (DeepSeek)
   └──POST /api/moderacion ──▶ valida la síntesis y la expresión de DeepSeek
```

DeepSeek se llama desde el navegador porque Vercel no puede llegar al `localhost` del usuario.
Ollama tiene que permitir el origen de la web en `OLLAMA_ORIGINS`.

### Formato de un turno (`lib/mesa.ts`)
```ts
type Turno = {
  n: number; ronda: number
  modelo: "openai" | "mistral" | "deepseek"
  personalidad: PersonalityId | null
  texto: string
  expresion: Expresion            // siempre del catálogo
  expresion_recibida?: string | null  // lo que propuso si no era válido
  version: string
}
```

## 5. Archivos

### Backend (fase 1, hecho y verificado)
| Archivo | Qué hace |
|---|---|
| `lib/expresiones.ts` | Catálogo `EXPRESIONES` (28 ids → nombre en español), `validarExpresion`, `extraerJson`, `parseIntervencion`, `CATALOGO_PROMPT` |
| `lib/personalities.ts` | 8 personalidades. `COMMON` pide responder SOLO `{"texto","expresion"}` con el catálogo; cada personalidad sugiere sus expresiones típicas |
| `lib/providers.ts` | `chatCompletion(..., {json: true})` añade `response_format: json_object` |
| `lib/mesa.ts` | `Seat`, `Hablante`, `HABLANTES`, `IDENTIDAD` (nombre, rol, color, tinta, redondez), `Turno`, `buildTurnMessages` |
| `app/api/turnos/route.ts` | 3 rondas en modo JSON, `parseIntervencion`, el servidor añade `modelo`, `personalidad` y `version` |
| `lib/synthesis.ts` | `MODERATOR_PROMPT` pide también `expresion`; `parseModeracion` |
| `app/api/moderacion/route.ts` | `POST {respuesta}` → 200 / 400 / 422 |
| `lib/stream.ts` | `streamTurns()`; `moderate()` llama a Ollama y valida con `/api/moderacion` |

### UI del periódico (fase 2, hecha con datos de ejemplo)
| Archivo | Qué hace |
|---|---|
| `app/page.tsx` | Vídeo fijo con blur + velo + hojas de debajo + la hoja del periódico |
| `app/globals.css` | Tokens de papel (`--paper`, `--ink`…), utilidades `neu-raised`, `neu-pressed`, `neu-inset`, `paper-sheet`, `paper-under` |
| `app/layout.tsx` | Oswald (`--font-display`) + Merriweather (`--font-serif`), tema claro forzado |
| `components/times/the-machine-times.tsx` | Contenedor con todo el estado (pregunta, perfiles, fase, edición especial, turnos, filtro, cursor, reproducción) |
| `components/times/masthead.tsx` | Franja superior, título y menú de secciones |
| `components/times/lead-story.tsx` | Foto con los 2 avatares, titular/campo, artículo, firma y controles |
| `components/times/turn-index.tsx` | Índice de turnos (columna izquierda / tira en móvil) |
| `components/times/moderator-column.tsx` | DeepSeek Moderadora (columna derecha) |
| `components/times/interventions-grid.tsx`, `opinion.tsx`, `section-title.tsx` | Secciones bajo la portada |
| `components/times/boop-avatar.tsx` | Envoltorio de `<boop-face>`: import dinámico, tamaño, 3D, redondez y `play()` del turno visible |
| `components/times/typewriter.tsx` | Texto que se escribe solo (entero con movimiento reducido y para lectores de pantalla) |
| `components/times/ui.ts` | Clases compartidas (`FOCUS`, `BTN`, `PILL`, `KICKER`, `META`) |
| `hooks/use-reduced-motion.ts` | `prefers-reduced-motion` |
| `lib/muestra.ts` | Debate de ejemplo (6 turnos; el 6 tiene `"bailar"` → `idle`) y conclusión de ejemplo |
| `lib/edicion-especial.ts` | Los 29 turnos de la edición especial (28 expresiones + 1 inválida) |
| `types/boopface.d.ts` | Tipos JSX de `<boop-face>` |

### De entregas anteriores (sin tocar)
`/api/debate`, `/api/openai`, `/api/mistral`, `lib/orchestrator.ts`, `lib/personas.ts`,
`lib/profiles.ts`. Se borraron `components/debate.tsx`, `chat-card.tsx`, `chat-input.tsx` y
`lib/debate.ts` (la UI antigua); su lógica de fases sirve de referencia en el historial de git.

## 6. BoopFace: lo que hay que saber

- Usar **`import("boopface/lite")`**. La versión completa carga skins con URLs dinámicas que
  Turbopack no empaqueta («Can't resolve <dynamic>»). La lite tiene todas las expresiones y 3D.
- Web Component `<boop-face size color eye-color auto-sleep petting>`. Métodos: `play(id)`,
  `reset()`, `setView("3d")`, `setHeadRoundness(0–100)`, `sleep()`, `wake()`.
- Eventos: `action-state` (`detail.action`, `phase`, `source`) y `face-state`. Las variantes
  `waiting-*` se emiten como acción `waiting`.
- **`wake` solo funciona si está dormido del todo** (dormirse tarda ~2,2 s). `boop-avatar.tsx`
  primero lo duerme si hace falta y luego lo despierta; tras `sleep` hace `reset()`.
- Respeta `prefers-reduced-motion` solo. **Deja de pintar cuando está fuera de pantalla**
  (por eso una captura de página completa puede mostrar un avatar vacío: no es un bug).

## 7. Pendiente

1. **Estética (lo siguiente, ver sección 0).**
2. **Fase 3 — conectar el debate real:**
   - Crear `hooks/use-debate.ts` con la lógica antigua: fases `idle | debating | moderating |
     done | error`, cursor derivado `number | "end"`, filtro, reproducción cada 5 s, reintento
     por fase, detener/abortar, usando `streamTurns` y `moderate`.
   - Sustituir `imprimir()` de `the-machine-times.tsx`, que ahora carga `lib/muestra.ts`.
   - Estados de la moderadora (p. ej. `waiting-*` en su avatar mientras modera), errores y
     estado visibles, y desactivar «Edición especial» mientras se genera.
3. **Fase 5:** repaso de móvil y movimiento reducido, `npm.cmd run build`, actualizar README.
4. **Vídeo de fondo:** `public/video/fondo.*` sale de una vista previa de Artlist **con marca de
   agua**. Hay que sustituirlo por el archivo con licencia antes de entregar. El original está
   en `media/vid/` (7,5 MB; no hace falta subirlo).
5. Commit, push y comprobar Vercel: **los hace el usuario.**

## 8. Verificación hecha

- `npx.cmd tsc --noEmit` y `npm.cmd run lint`: sin errores.
- `/api/moderacion`: válida → se mantiene; `"bailar"` → `idle` + `expresion_recibida`; sin
  expresión → `idle` + `null`; con prefijo `<think>` → OK; JSON roto → 422; body vacío → 400.
- `/api/turnos` real: OpenAI `think`/`think`/`bow`, Mistral escéptica `inspect`/`inspect`/`shake`.
- Edición especial con Playwright (Chrome) escuchando `action-state` por avatar: los 28 turnos
  reproducen su expresión en el avatar correcto, también hacia atrás; el 29 queda en reposo
  con el aviso «propuso «bailar»…». Sin errores de consola.
- 1440 px y 375 px, con y sin movimiento reducido: sin scroll horizontal.

## 9. Ollama

- Modelo: **`deepseek-r1:8b`** → `ollama pull deepseek-r1:8b`.
- **La app de escritorio no siempre arranca el servidor:** `ollama serve` y comprobar con
  `ollama list`.
- `OLLAMA_ORIGINS=https://ollama-vs-openai-five.vercel.app,http://localhost:3000` (variable de
  usuario). Reiniciar `ollama serve` tras cambiarla.
- En el PC original: ejecutable en `D:\Ollama\ollama.exe`, modelos en `D:\Ollama\Models`
  (`OLLAMA_MODELS`), GPU NVIDIA T1000 8 GB (~23 tokens/s).
- **Truco con DeepSeek:** Ollama 0.40.19 ignora `think: false`. Se añade un prefill
  `{ role: "assistant", content: "<think>\n\n</think>\n\n" }`. **No se combina con `format`**
  («Failed to initialize samplers»): el JSON se pide en el prompt. Moderación: 10–30 s;
  timeout 180 s.

## 10. Variables de entorno

| Variable | Dónde | Obligatoria |
|---|---|---|
| `OPENAI_API_KEY` | `.env.local` y Vercel (Production) | Sí |
| `MISTRAL_API_KEY` | `.env.local` y Vercel (Production) | Sí (cuenta con plan; si no, 402) |
| `OPENAI_MODEL`, `MISTRAL_MODEL` | Servidor | No |
| `NEXT_PUBLIC_OLLAMA_URL`, `NEXT_PUBLIC_OLLAMA_MODEL` | Build | No |
| `OLLAMA_ORIGINS` | PC del usuario | Sí, para la moderación |

`.env.local` **no se sube a git**: en el otro ordenador hay que crearlo de nuevo con las claves.

## 11. Problemas ya resueltos

| Síntoma | Causa y solución |
|---|---|
| `npm` no se reconoce / scripts deshabilitados | Usar `npm.cmd`, o `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Turbopack «Can't resolve <dynamic>» con BoopFace | Importar `boopface/lite` |
| Desbordamiento horizontal en móvil | Hijos de grid con `min-w-0` |
| Avatar de DeepSeek vacío en escritorio | Faltaba `lg:items-stretch` en la columna (el marco medía 0) |
| `wake` no hacía nada | Ver sección 6 |
| «No se pudo conectar con Ollama» | `ollama serve` y revisar `OLLAMA_ORIGINS` |
| DeepSeek 504 o vacío | Prefill `<think></think>` (sección 9) |
| `chatCompletion is not a function` en dev | Reiniciar `npm run dev` |

## 12. Normas de trabajo acordadas

- Responder en español.
- **Hacer solo lo que el usuario pide.** Proponer ideas antes de rediseñar; con dudas, modo plan.
- No hacer commit ni push sin que el usuario lo pida.
- No pedir ni mostrar claves de API, y no compartir datos personales del usuario.
- Leer `node_modules/next/dist/docs/` antes de usar APIs de Next.js.
- Lint de react-hooks: nada de `setState` directo dentro de un efecto (sí dentro de callbacks
  u observers). Por eso el cursor de turnos es un valor derivado.
- Pruebas visuales: Playwright con el Chrome instalado
  (`C:/Program Files/Google/Chrome/Application/chrome.exe`).
