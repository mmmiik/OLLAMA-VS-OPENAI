# Contexto del proyecto — Mesa de debate IA

Este documento sirve para retomar el proyecto, tú o una sesión de IA. Resume en qué punto está, por qué se tomaron las decisiones y qué falta. El README es la documentación de entrega. Este archivo es la memoria de trabajo.

- **Repositorio local:** `d:\0612\ollama vs openai\ollamavsopenmiquel`, rama `main`.
- **Despliegue:** https://ollama-vs-openai-five.vercel.app. Vercel redespliega solo al hacer push a GitHub.
- **Stack:**
  - Next.js 16.4 con App Router, React 19.3 y Tailwind 4.
  - Iconos de lucide-react.
  - TypeScript.

> ⚠️ **Antes de tocar código:** según `AGENTS.md`, esta versión de Next.js no coincide con lo que la mayoría de modelos conoce. Consulta antes `node_modules/next/dist/docs/`.

---

## 1. Historial de entregas

| Entrega | Qué se pedía | Estado |
|---|---|---|
| Primera versión | Debate entre IAs (Ollama, OpenAI y Mistral) en una tarjeta de chat | Entregada |
| **0613** | Endpoint `/api/debate` con validación, síntesis de DeepSeek, timeouts y pruebas en el README | Entregada |
| **Actual: «mejorar la interfaz»** | Personalidades, navegación por turnos, moderadora DeepSeek y diseño neumórfico accesible | **Hecha y verificada en local. Falta commit, push y comprobar Vercel** |

### Lo que pide la entrega actual
- **Papeles:** OpenAI y Mistral son los participantes. DeepSeek, en local con Ollama, es la moderadora y devuelve **acuerdos, desacuerdos y una cuestión abierta**.
- **Personalidades:** dos selectores con al menos 6 de las 8 personalidades y la descripción de la elegida. Se envía el id del perfil a la API y el servidor aplica sus instrucciones.
- **Prueba de dos debates:** misma pregunta («¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?»), cambiando solo una personalidad.
- **Validación y estados:**
  - Una pregunta vacía o con solo espacios no se envía.
  - Durante la generación no se puede volver a enviar.
  - Hay estado de carga.
  - El reintento conserva la pregunta y las personalidades.
- **Durante la moderación:** las intervenciones ya recibidas se pueden ver mientras DeepSeek modera.
- **Navegación:**
  - Anterior y Siguiente.
  - Contador «Turno 2 de N».
  - Filtro por participante.
  - Reproducir/Pausar, que es opcional.
- **Resultado:** la síntesis aparece destacada. Un debate nuevo reinicia el turno y el filtro.
- **Diseño neumórfico accesible:**
  - Texto legible y foco visible.
  - Botones activos y desactivados distinguibles.
  - Funciona en pantalla estrecha y con teclado.
- **Entrega:** el enlace de Vercel, con las Environment Variables configuradas.

### Decisiones del usuario
- 3 rondas, con 3 intervenciones de cada participante, **6 turnos en total**.
- Sin prisa para esta versión: «haz lo que mejor venga o pida la app». Por eso los turnos llegan en **streaming NDJSON**.

---

## 2. Arquitectura

```
Navegador ──POST /api/turnos──▶ Servidor (Vercel o local)
   │                              ├─ OpenAI   (OPENAI_API_KEY)
   │◀── NDJSON, un turno por línea┘─ Mistral  (MISTRAL_API_KEY)
   │
   └──POST http://localhost:11434/api/chat ──▶ Ollama en ESTE PC (DeepSeek moderadora)
```

**Por qué DeepSeek se llama desde el navegador:** el servidor de Vercel no puede llegar al `localhost` del PC del usuario, y el navegador sí. Para que el navegador pueda hablar con Ollama, este tiene que permitir el origen de la web en `OLLAMA_ORIGINS`.

### Flujo de un debate
1. El usuario escribe la pregunta y elige las dos personalidades.
2. `streamTurns()` llama a `/api/turnos`, que valida la petición y abre el stream.
3. OpenAI abre el debate y los dos participantes se alternan durante 3 rondas. Cada turno se envía en cuanto está listo: unos 2 s por turno y entre 11 y 13 s para los 6.
4. Al llegar el evento `fin`, el navegador llama a `moderate()`, que envía la transcripción a DeepSeek. Tarda entre 10 y 30 s.
5. Se muestra la síntesis. Si solo falla la moderación, **Reintentar** repite solo la moderación, sin rehacer los turnos.

---

## 3. Archivos

### Nuevos (entrega actual)
| Archivo | Qué hace |
|---|---|
| `lib/personalities.ts` | Define las 8 personalidades (analítica, escéptica, pragmática, creativa, empática, estratega, pedagógica y conciliadora). Cada una tiene `{nombre, descripcion, instrucciones}`. Exporta también `isPersonalityId()`. Las instrucciones son prosa sin markdown, de 110 palabras como máximo y en español. |
| `lib/mesa.ts` | Tipos y constantes compartidos por cliente y servidor: `Seat`, `SEATS`, `ROUNDS=3`, `TOTAL_TURNS=6` y `MAX_QUESTION=500`. Los colores son ámbar para OpenAI, sky para Mistral y esmeralda para la moderadora. También define `Turno` y `TurnosEvent`, y contiene `buildTurnMessages()`, que construye el historial desde el punto de vista de cada participante y añade una nota de moderación. |
| `lib/synthesis.ts` | Contiene `SynthesisData`, `SYNTHESIS_SCHEMA`, `parseSynthesis()`, `MODERATOR_PROMPT` y `buildModeratorMessages()`. No depende del servidor. |
| `app/api/turnos/route.ts` | Recibe `POST {pregunta, perfiles:{openai, mistral}}` y responde en NDJSON. Valida la petición antes de llamar a ningún modelo: si no es válida devuelve 400 con `errores[]`, y si faltan claves devuelve 500. `maxDuration = 60`. La generación se cancela si el cliente aborta. |
| `components/neu.ts` | Clases neumórficas reutilizables: `FOCUS`, `BUTTON` y `TOGGLE`. |
| `components/personality-select.tsx` | Etiqueta, `<select>` nativo y la descripción de la personalidad con `aria-live`. |
| `components/turn-viewer.tsx` | Muestra una intervención cada vez, con los botones de filtro (`aria-pressed`), Anterior/Siguiente, el contador, Reproducir/Pausar y la navegación con las flechas ← →. |
| `components/synthesis-card.tsx` | Tarjeta de la conclusión con acuerdos, desacuerdos y la cuestión abierta destacada. |

### Modificados
- `components/debate.tsx`: reescrito. Contiene el estado y las fases `idle | debating | moderating | done | error`, el cursor derivado (`number | "end"`), el reintento por fase y la reproducción cada 5 s.
- `lib/stream.ts`: reescrito con `streamTurns()`, `moderate()` y `readLines()`.
- `lib/providers.ts`: añade `chatCompletion("openai" | "mistral", …)`, `MISTRAL_MODEL` y el tipo `ProviderName`.
- `lib/orchestrator.ts`, que es la parte de `/api/debate`: ahora usa `parseSynthesis` y `SYNTHESIS_SCHEMA` de `lib/synthesis.ts`.
- `components/chat-card.tsx` y `app/page.tsx`: márgenes y tamaños adaptados a móvil.
- `app/globals.css` y `app/layout.tsx`: **solo cambios de formato de Prettier**.
- `README.md`: reescrito. La entrega 0613 queda al final, bajo «Entrega anterior (0613)».

### Borrados
- `lib/debate.ts` y `components/chat-input.tsx`, que pertenecían a la interfaz antigua de Demos, Tribuno y Aequitas.

### Sin tocar, de la entrega anterior
- `/api/debate`, `/api/openai`, `/api/mistral`, `lib/personas.ts` y `lib/profiles.ts`.

---

## 4. Ollama en este PC

- El ejecutable está en `D:\Ollama\ollama.exe` y los modelos en `D:\Ollama\Models`.
- Hay variables de entorno de usuario definidas: `OLLAMA_MODELS=D:\Ollama\Models`, la carpeta `D:\Ollama` en el PATH y `OLLAMA_ORIGINS=https://ollama-vs-openai-five.vercel.app,http://localhost:3000`.
- **La app de escritorio (`ollama app.exe`) no arranca el servidor.** Hay que arrancarlo a mano:
  ```
  ollama serve
  ```
  y comprobarlo con `ollama list`. El modelo que se usa es `deepseek-r1:8b`.
- GPU NVIDIA T1000 de 8 GB, que genera unos 23 tokens/s.
- Si cambias el dominio de Vercel, añádelo a `OLLAMA_ORIGINS` y reinicia `ollama serve`.

### Truco imprescindible con DeepSeek
Ollama 0.40.19 **ignora `think: false`** con `deepseek-r1:8b`. Con la opción ignorada, el modelo razona durante minutos y devuelve el contenido vacío o agota el tiempo.

- **Solución:** añadir al final de los mensajes un prefill de la asistente con el bloque de razonamiento vacío:
  ```js
  { role: "assistant", content: "<think>\n\n</think>\n\n" }
  ```
- **No se puede combinar con `format`** (JSON schema), porque Ollama devuelve «Failed to initialize samplers». Por eso `moderate()` pide el JSON en el prompt y lo lee con `parseSynthesis()`, que toma el texto desde el primer `{` hasta el último `}`.
- Con este truco, la moderación tarda entre 10 y 30 s, y más la primera vez mientras carga el modelo. El timeout está en 180 s.

---

## 5. Variables de entorno

| Variable | Dónde | Obligatoria |
|---|---|---|
| `OPENAI_API_KEY` | `.env.local` y Vercel (Production) | Sí |
| `MISTRAL_API_KEY` | `.env.local` y Vercel (Production) | Sí. Tiene que ser de una cuenta con plan; si no, Mistral devuelve 402 |
| `OPENAI_MODEL`, `MISTRAL_MODEL` | Servidor | No. Por defecto `MISTRAL_MODEL` es `mistral-small-latest` |
| `NEXT_PUBLIC_OLLAMA_URL`, `NEXT_PUBLIC_OLLAMA_MODEL` | Build | No. Por defecto son `http://localhost:11434` y `deepseek-r1:8b`. Se fijan al hacer `next build` |
| `OLLAMA_ORIGINS` | PC del usuario, no Vercel | Sí, para que el navegador pueda hablar con Ollama |

- **Nunca** se pegan claves en el chat ni se suben a git. `.env.local` está en `.gitignore`.

---

## 6. Verificación hecha (en local)

- `npx tsc --noEmit`, `npm run lint` y `npm run build` pasan sin errores.
- Con `curl`:
  - Una pregunta vacía, una con solo espacios o una personalidad desconocida devuelven 400 al momento.
  - El stream envía los 6 turnos en unos 12 s.
- Con Playwright y Chrome a 375 px y en escritorio:
  - **Pantalla:** no hay desbordamiento horizontal.
  - **Validación:** con solo espacios, el botón queda desactivado y aparece el aviso.
  - **Teclado:**
    - El orden de Tab es correcto.
    - Se puede completar un debate entero solo con teclado.
    - Las flechas ← → y el botón Anterior funcionan.
  - **Tiempos:** el primer turno aparece a los 2,7 s, los 6 a los 11,8 s y la síntesis a los 38 s.
  - **Filtro:** con Mistral muestra «Turno 1 de 3».
  - **Reproducción:** Reproducir avanza y Pausar se detiene.
  - **Nuevo debate:** reinicia el filtro a Todos.
  - **Consola:** sin errores.
- **Prueba de personalidad:** con Mistral escéptica, la moderadora encontró 0 acuerdos y 5 desacuerdos; con Mistral conciliadora, 6 acuerdos y 2 desacuerdos. Los extractos están en el README.

### Limitaciones conocidas
- DeepSeek de 8B no siempre es fiel:
  - Varía entre ejecuciones.
  - Una vez atribuyó a OpenAI una idea de Mistral.
  - En otra ejecución con Mistral conciliadora no encontró acuerdos.
- Probé un prompt más estricto, con «X sostiene que…; Y sostiene que…», y no mejoró, así que lo quité. Esto está documentado en el README.
- La moderación solo funciona en un PC con Ollama arrancado y con el origen permitido en `OLLAMA_ORIGINS`. Desde otro ordenador se ven los turnos, pero la moderación da error y ofrece Reintentar.

---

## 7. Problemas ya resueltos (por si reaparecen)

| Síntoma | Causa y solución |
|---|---|
| «No se pudo conectar con Ollama» | El servidor no estaba arrancado. Ejecutar `ollama serve` (la app de escritorio no basta) y revisar `OLLAMA_ORIGINS`. |
| `ollama` no se reconoce en la terminal | No estaba en el PATH. Añadir `D:\Ollama` a la variable de usuario y abrir una terminal nueva. |
| Mistral devuelve 402 | La clave era de una cuenta sin plan. Usar una clave válida en `.env.local` y en Vercel, y redesplegar. |
| DeepSeek devuelve 504 o una respuesta vacía | Ver el apartado del prefill `<think></think>` en la sección 4. |
| `chatCompletion is not a function` en dev | Módulo obsoleto en Turbopack. Reiniciar `npm run dev`. |
| `git commit` falla por la identidad | El usuario hace sus propios commits y push. |

---

## 8. Pendiente

1. **Commit y push**, que hace el usuario:
   ```
   git add -A
   git commit -m "Card de debate: personalidades, navegación por turnos y moderadora DeepSeek"
   git push
   ```
2. En Vercel, comprobar que `OPENAI_API_KEY` y `MISTRAL_API_KEY` están en **Production** y esperar a que termine el redespliegue.
3. Arrancar `ollama serve` en el PC y probar https://ollama-vs-openai-five.vercel.app en Chrome o Edge con un debate completo.
4. Entregar el enlace de Vercel.

## 9. Normas de trabajo acordadas

- Responder en español.
- No hacer commit ni push sin que el usuario lo pida.
- No pedir ni mostrar claves de API, y no compartir datos personales del usuario.
- Leer la documentación de `node_modules/next/dist/docs/` antes de usar APIs de Next.js.
- Las reglas de react-hooks del lint prohíben llamar a `setState` directamente dentro de un efecto. Por eso el cursor de turnos es un valor derivado.
