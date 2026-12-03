# Contexto del proyecto — The Machine Times (Mesa de debate IA)

Este documento sirve para retomar el proyecto desde cualquier ordenador, tú o una sesión de IA.
Resume en qué punto está, por qué se tomaron las decisiones y qué falta. El README es la
documentación de entrega; este archivo es la memoria de trabajo.

> **Para la sesión de IA que lea esto:** cuando el usuario pida que le leas la información o
> que le digas qué quería hacer, empieza por la sección **0. LO SIGUIENTE**. A 3 dic 2026 el
> proyecto está **terminado**: solo queda que el usuario haga commit, push y compruebe Vercel.

---

## 0. LO SIGUIENTE (prioridad del usuario, 3 dic 2026)

**Estado a 3 dic 2026: el proyecto está terminado** (estética, fase 3 y fase 5 hechas). Solo
falta que el usuario haga commit y push y compruebe Vercel. Lo de abajo es el historial de lo
que pidió.

**Lo importante a continuación era seguir trabajando la estética del sitio.** Lo que quiere el
usuario, con sus palabras resumidas:

1. **Todo un poco más oscuro.** Ahora el papel es muy claro (`#f6f4ef`) y el fondo es un velo
   crema sobre el vídeo. Quiere un ambiente general más oscuro (papel más envejecido/tostado,
   fondo más oscuro, sombras más profundas), sin perder legibilidad.
2. **Un periódico más realista:** que casi no haya apartados aparte de los de las IAs. Hoy hay
   bastante «interfaz web» (franja superior con botones, nav de secciones, textos de ayuda,
   rejilla «Las intervenciones», bloque «Opinión», columna de índice…). La idea es que parezca
   un periódico de verdad, donde casi todo el contenido son las IAs y su debate.
3. *(Hecho, ver más abajo.)* **Que todo se mueva como los diarios de Harry Potter** (El Profeta): fotos que se mueven
   dentro de su marco, titulares y texto que aparecen como tinta, elementos «vivos» en la
   página. Respetando `prefers-reduced-motion`.
4. **En general, más detalle:** acabados de periódico real (texturas, filetes, ornamentos,
   tipografía más cuidada, pies de foto, columnas de texto, etc.).

**Hecho el 3 dic 2026 (puntos 1, 2 y 4):** papel tostado `#e8dfcb`, velo y fondo oscuros,
sombras profundas; tintas de las IAs oscurecidas para mantener contraste AA. Cabecera con
«orejas» (lema a la izquierda y la edición especial a la derecha) y línea de fecha entre
filetes dobles, sin menú ni circulitos. El índice es un sumario sobrio («En esta edición», con
huecos «por imprimir»). La columna de DeepSeek es solo foto, pie, estado y un breve. Se
eliminaron «Las intervenciones» (`interventions-grid.tsx`, `section-title.tsx`) y el bloque
negro de «Opinión»: ahora es un **editorial** a dos columnas que solo aparece cuando hay
conclusión. Texto justificado con guiones (solo desde `sm`). **Queda el punto 3 (movimiento
estilo El Profeta)**, que el usuario aplazó; las fotos reales también se probarán más adelante.

**Rediseño de la portada (3 dic 2026, según un esquema del usuario):**
- **Izquierda:** índice numerado (1, 2, 3…) de lo que se habla; al pulsar, el chat salta a ese turno.
- **Centro:** la pregunta como titular y el **chat** OpenAI ↔ Mistral, maquetado como la
  transcripción de una entrevista (OpenAI a la izquierda y Mistral a la derecha con un filete
  de su color, DeepSeek al centro en la edición especial). Controles fijos al pie.
- **Derecha:** «En la mesa», las **3 fotos de prensa** (OpenAI, Mistral y DeepSeek). Cada avatar
  muestra el gesto de **su última intervención** hasta el turno visible, y DeepSeek el de su
  conclusión. En escritorio las columnas laterales son `sticky`; en móvil las fotos forman una
  tira fija arriba.
- **Papel gris de prensa** `#e7e5df` (el usuario **no quiere amarillos**). Fondo menos oscuro y
  con menos blur (`1.5px`), para que se intuya el texto del vídeo.
- **Avatares con la skin «Patterns · Halftone» (1715)**, la trama de una foto de periódico,
  virada con `filter: hue-rotate()` al color de cada IA (`IDENTIDAD.filtro`). Ver sección 6.

**Conversación «viva» (3 dic 2026, petición del usuario):**
- **Índice con titulares:** cada modelo devuelve también `"titulo"` (1–2 palabras que resumen
  su argumento, p. ej. «Criterios claros»); `parseIntervencion` lo limpia y el servidor lo añade
  al turno (`Turno.titulo?`). Si falta (p. ej. edición especial), se muestra el nombre del gesto.
  **El usuario no quiere que el índice repita el texto del párrafo.**
- **Reproducción automática desde el principio:** al imprimir (y en la edición especial) la
  conversación arranca sola. Cada turno se escribe letra a letra (`Typewriter`, 55 car/s) y,
  al terminar, pausa de 1,4 s y el siguiente. Si aún no ha llegado del servidor, «Mistral está
  pensando…» y su avatar hace `think`. El chat y el índice solo muestran lo ya «dicho»
  (`alcance`); lo ya escrito no se vuelve a animar (`escrito`). El editorial, el estado y la
  animación de espera de DeepSeek no aparecen hasta que la conversación termina de verse.
  Con movimiento reducido el texto sale entero y la pausa depende de su longitud.

**Textura y movimiento «El Profeta» (3 dic 2026):** todo en `app/globals.css`.
- `paper-sheet`: luz en diagonal, bordes más oscuros, manchas grandes (ruido de baja
  frecuencia), grano fino y sombra profunda. `paper-curl`: sombras de esquinas levantadas.
- `foto-viva` (el avatar se mece dentro del marco) + `foto-grano` (grano y viñeta fijos).
  `ink-in` / `ink-in-lento`: solo un fundido de opacidad al aparecer algo nuevo.
- **El usuario lo RECHAZÓ (no volver a ponerlo):** pliegue horizontal en mitad de la página,
  desenfoques (blur) al aparecer, brillo animado en la cabecera, parpadeo de las fotos y
  `text-shadow` de tinta. Quiere realismo y movimiento del periódico, no «probar efectos».
- **Scroll:** nunca arrastrar al lector mientras se escribe. Solo se lleva a la vista el turno
  nuevo si el anterior estaba a la vista (o si navega con botones/índice).
- Tinta más negra (`--ink: #0b0b0b`) y texto del chat a 16,5 px, sin atenuar los turnos
  inactivos: el usuario pidió «más contundencia y negro en la letra».
- Las cajas del chat tienen margen interior en los cuatro lados (`px-5 py-4`).
- **Tipografía (elegida por el usuario):** **Newsreader** (`font-headline`, `--font-headline`)
  para los títulos: cabecera, titular, editorial, titulares y números del índice y letra
  capital. **Inter** para todo lo demás (texto, etiquetas, botones, pies): `font-display`,
  `font-serif` y `font-sans` apuntan a `--font-texto`. Cabecera «The Machine Times» en caja
  alta y baja, **peso 600, `letter-spacing: -0.04em`, 5,3em** (valores del usuario), en una
  línea (`min(5.3em, 9vw)`, en `lg` `min(5.3em, 5.8vw)`); las orejas solo desde `lg`. Titular
  `clamp(2.4rem, 5.2vw, 4.25rem)`. Texto del chat en Inter 16 px, interlineado 1,7, alineado
  a la izquierda (justificado queda mal en palo seco). Sustituyen a Playfair, Oswald y
  Merriweather.

**Accesorios de los avatares (3 dic 2026):** chistera (OpenAI, sin antena), monóculo con
cadenita (Mistral) y bigote de manillar + pajarita (DeepSeek), en negro y grises. La chistera
(rehecha a petición del usuario) tiene copa acampanada, tapa, cinta, ala curvada y brillo. `components/times/accesorios.ts`
(`vestir()`): BoopFace no tiene accesorios, así que se inyecta SVG en su shadow DOM. En vista
3D la cabeza son capas dentro de `.view-3d` (otro shadow DOM): chistera, bigote y pajarita en
`.layer.face svg` (coordenadas 240×240) y el monóculo en `#eye1-rightEye` de la capa del ojo
(centro del ojo en 0,0). **Las capas `.layer.face` y la del ojo tienen `overflow: hidden`:**
hay que quitarlo o el sombrero y el monóculo salen cortados (por eso la primera chistera se
veía chata). Los marcos de foto tienen más margen arriba (`pt-4 lg:pt-6`) para que quepa la
chistera, que va ladeada sobre el lado derecho de la cabeza. También se ponen en la
vista plana (`#headMotion` / `#rightEye`). `boop-avatar.tsx` los repone con un
`MutationObserver` + comprobación cada 800 ms (BoopFace reconstruye las capas).

**Lectura de la conversación (3 dic 2026, petición del usuario):**
- **Antes de cada turno, quien va a hablar «está pensando»** (bocadillo con tres puntos que
  laten y gesto `think` en su foto) durante 1,3–3 s, aunque la respuesta ya haya llegado:
  así no parece grabado. Si aún no ha llegado del servidor, sigue pensando hasta que llega.
- **El avance se cuenta por número de turno** (`cursorN`, `alcanceN`, `escritoN` en
  `the-machine-times.tsx`), no por posición: filtrar por OpenAI/Mistral pausa y muestra solo
  lo ya dicho de esa IA; al volver a «Todos» no aparece nada de golpe y la conversación sigue.
- **Controles en estilo periódico:** una línea de texto entre filetes encima de la conversación
  («Ver: Todos · OpenAI · Mistral» y «‹ Anterior 1/6 Siguiente › | Pausar»), sin franja gris,
  sin pastillas ni botones en relieve y sin ser `sticky`. **El usuario rechazó la barra gris.**

Recordatorio de cómo trabaja el usuario: **hacer solo lo que pide**, proponer ideas de diseño
antes de cambiar mucho y, si hay dudas, entrar en modo plan y preguntar. No rehacer el diseño
por iniciativa propia (ya pasó una vez y lo rechazó).

**Fase 3 hecha (3 dic 2026):** el debate real está conectado (`hooks/use-debate.ts`), ver
sección 7. Probado con los tres modelos reales en el PC del aula.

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
- **Portada en tres columnas** (rediseño del 3 dic, ver sección 0): índice · chat · fotos de
  los tres participantes.
- **Configuración en la propia portada:** el titular es un campo hundido; la personalidad se
  elige bajo la foto de cada participante.
- **Botón «Edición especial · 28 expresiones»** donde la referencia tiene SUBSCRIBE.
- La expresión de DeepSeek se valida en el servidor con **`/api/moderacion`**.
- **Blanco y negro; el color solo lo llevan las IAs** (OpenAI ámbar `#f5a524`, Mistral azul
  `#3ba7f0`, DeepSeek verde `#22b884`).
- Bajo la portada solo queda el **Editorial** de DeepSeek (antes había «Las intervenciones» y
  un bloque negro de «Opinión»; se quitaron por recargar la página).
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
| `app/layout.tsx` | Newsreader (`--font-headline`, títulos) + Inter (`--font-texto`, el resto), tema claro forzado |
| `components/times/the-machine-times.tsx` | Contenedor con todo el estado (pregunta, perfiles, fase, edición especial, turnos, filtro, cursor, reproducción) |
| `components/times/masthead.tsx` | Orejas (lema y edición especial), título y línea de fecha |
| `components/times/debate-chat.tsx` | Titular/campo de la pregunta, el chat (transcripción) y los controles |
| `components/times/turn-index.tsx` | Índice numerado de turnos (columna izquierda / tira en móvil) |
| `components/times/participants.tsx` | «En la mesa»: las 3 fotos, estado, gesto y selector de personalidad |
| `components/times/opinion.tsx` | Editorial de la moderadora (cuestión abierta, acuerdos y desacuerdos) |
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

- **Versión completa con skins, fuera de Turbopack.** `scripts/copy-boopface.mjs` (en
  `predev` y `prebuild`) copia `node_modules/boopface` a `public/vendor/boopface/` (ignorado en
  git y en eslint), y `boop-avatar.tsx` lo carga con `import(/* webpackIgnore: true */ url)`.
  Importarlo normal falla («Can't resolve <dynamic>») porque las skins se descargan con URLs
  dinámicas. Los tipos siguen saliendo de `boopface/lite`.
- Skin **1715 «Patterns · Halftone»**: color fijo rosa y ojos fijos (`eyeColor: false`); el tono
  de cada IA se consigue con `IDENTIDAD[h].filtro` (`hue-rotate`) en el contenedor.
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
2. **Fase 3 — HECHA.** `hooks/use-debate.ts`: fases `idle | debating | moderating | done |
   error`, `streamTurns` + `moderate`, reintento por fase (si falla la moderación se conservan
   los turnos y solo se repite la moderación), detener (se queda lo recibido). En
   `the-machine-times.tsx`: cursor `number | "end"` (sigue al último turno mientras llegan),
   la reproducción espera si siguen llegando, «Edición especial» desactivada mientras se genera
   y, al salir de ella, se vuelve al debate. DeepSeek hace `waiting-wave` mientras modera.
   - Probado en Chrome: sin claves → error 500 visible con «Reintentar el debate»; turnos
     simulados + Ollama simulado → editorial; Ollama caído → «Reintentar la moderación» con los
     6 turnos conservados; detener → «Edición detenida»; **turnos simulados + DeepSeek real** en
     el PC del aula → conclusión validada en 54 s (primera carga del modelo).
   - **Probado con todo real** (OpenAI + Mistral + DeepSeek local): 6 turnos en ~16 s y
     editorial en ~50 s; cada avatar reproduce su expresión (p. ej. OpenAI `think`, Mistral
     `wary`/`refuse`, DeepSeek `waiting` → `ponder`). Sin errores de consola.
   - Arreglado: DeepSeek a veces devuelve un desacuerdo como objeto `{"OpenAI": "…",
     "Mistral": "…"}` y salía «[object Object]». `parseSynthesis` lo convierte en «OpenAI: …;
     Mistral: …» y el prompt pide frases de texto.
   - `lib/muestra.ts` ya solo aporta `MUESTRA_PREGUNTA` y `MUESTRA_PERFILES`.
3. **Fase 5 — HECHA (3 dic 2026):** `npm.cmd run build` sin errores (incluye `prebuild` que
   copia BoopFace) y build de producción probada en Chrome; repaso a 375 px con movimiento
   reducido hasta el editorial (sin animaciones, sin scroll horizontal); README actualizado;
   `lib/muestra.ts` reducido a la pregunta de ejemplo y las personalidades por defecto.
   Arreglado en el repaso: la foto de DeepSeek decía «Conclusión lista» antes de que la
   conversación terminara de verse.
4. **Vídeo de fondo:** `public/video/fondo.*` es una vista previa de Artlist **con marca de
   agua**. **El usuario decidió dejarlo así:** es una actividad de clase, sin publicar ni
   lucrarse. No insistir en cambiarlo.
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
- **PC del aula:** `D:\Ollama\ollama.exe`, modelo ya descargado en `D:\Ollama\Models`, pero
  **sin** `OLLAMA_MODELS` ni `OLLAMA_ORIGINS` como variables de usuario. Arrancarlo así
  (PowerShell): `$env:OLLAMA_MODELS="D:\Ollama\Models"; $env:OLLAMA_ORIGINS="https://ollama-vs-openai-five.vercel.app,http://localhost:3000"; & "D:\Ollama\ollama.exe" serve`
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
| Turbopack «Can't resolve <dynamic>» con BoopFace | Cargarlo desde `public/vendor` sin empaquetar (sección 6) |
| Desbordamiento horizontal en móvil | Hijos de grid con `min-w-0` |
| Avatar de DeepSeek vacío en escritorio | Faltaba `lg:items-stretch` en la columna (el marco medía 0) |
| `wake` no hacía nada | Ver sección 6 |
| «No se pudo conectar con Ollama» | `ollama serve` y revisar `OLLAMA_ORIGINS` |
| DeepSeek 504 o vacío | Prefill `<think></think>` (sección 9) |
| `chatCompletion is not a function` en dev | Reiniciar `npm run dev` |
| «La síntesis de DeepSeek no es un JSON válido» (de vez en cuando) | **No es el timeout** (ese da «no terminó en 180 s»). DeepSeek 8B a veces se sale del formato. `lib/json-tolerante.ts` repara comillas sin escapar, comas de más, comillas tipográficas, bloques ```json y saltos de línea; el prompt pide citar con «»; y `moderate()` reintenta una vez sola si la respuesta es ilegible (422). En 14 pruebas reales no falló ninguna. |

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
