# Mesa de debate IA — Ollama vs OpenAI, con Mistral de mediadora

Escribes un tema u opinión y dos IAs lo debaten durante **5 intervenciones cada una**:

| Papel | Nombre | Modelo | Dónde se ejecuta |
| --- | --- | --- | --- |
| Analista político | **Demos** | `deepseek-r1:8b` vía Ollama | En tu ordenador (el navegador llama a tu Ollama) |
| Extremista (personaje ficticio) | **Tribuno** | OpenAI (`gpt-4.1-mini`) | Servidor → API de OpenAI |
| Jueza / mediadora | **Aequitas** | Mistral (`mistral-small-latest`) | Servidor → API de Mistral |

Cuando acaban las 10 intervenciones, Aequitas lee la transcripción completa y da su veredicto:
argumentos positivos y negativos de cada uno, una puntuación sobre 10 y quién tiene la razón.

Stack: Next.js 16 (App Router), React 19, Tailwind CSS 4.

## Arquitectura

```
Navegador ──(fetch directo)──▶ Ollama en http://localhost:11434/api/chat   (Demos)
    │
    ├──▶ /api/openai  ──▶ api.openai.com   (Tribuno)    ┐ las API keys
    └──▶ /api/mistral ──▶ api.mistral.ai   (Aequitas)   ┘ solo viven en el servidor
```

- [lib/stream.ts](lib/stream.ts): `streamReply(provider, messages, signal)` es un async generator
  que devuelve el texto en streaming. Para `ollama` llama directamente a Ollama desde el
  navegador y lee su NDJSON. Para `openai` y `mistral` llama a las rutas del servidor.
- [lib/debate.ts](lib/debate.ts): turnos, historial de cada orador, prompt de la jueza y
  parseo del veredicto.
- [lib/personas.ts](lib/personas.ts): los system prompts de cada personaje.
- [app/api/openai](app/api/openai/route.ts) y [app/api/mistral](app/api/mistral/route.ts):
  proxys en streaming que añaden la API key y el system prompt.
- [components/debate.tsx](components/debate.tsx): la interfaz (orquesta los turnos en el cliente).

### ¿Por qué Ollama se llama desde el navegador?

Una ruta `/api/...` desplegada en Vercel se ejecuta en un servidor de Vercel. Para ese código,
`localhost:11434` es la propia máquina de Vercel, donde no hay ningún Ollama. Tu Ollama solo es
"localhost" para el navegador que se ejecuta en tu ordenador. Por eso la petición a Ollama la
hace el navegador.

## Puesta en marcha (local)

1. Instala [Ollama](https://ollama.com) y descarga el modelo:
   ```bash
   ollama pull deepseek-r1:8b
   ```
2. Crea `.env.local` en la raíz (está en `.gitignore`, **no se sube**):
   ```env
   OPENAI_API_KEY=sk-...
   MISTRAL_API_KEY=...

   # Opcionales
   # OPENAI_MODEL=gpt-4.1-mini
   # MISTRAL_MODEL=mistral-small-latest
   # NEXT_PUBLIC_OLLAMA_URL=http://localhost:11434
   # NEXT_PUBLIC_OLLAMA_MODEL=deepseek-r1:8b
   ```
3. Arranca:
   ```bash
   npm install
   npm run dev
   ```
   Abre http://localhost:3000. En local Ollama ya acepta peticiones desde `localhost`
   sin configurar nada.

Las variables `NEXT_PUBLIC_*` se incrustan en el JavaScript del navegador **al hacer el build**:
si las cambias en Vercel, hay que volver a desplegar.

## Despliegue en Vercel

1. Sube el repo a GitHub e impórtalo en Vercel.
2. En *Settings → Environment Variables* añade `OPENAI_API_KEY` y `MISTRAL_API_KEY`
   (y los opcionales si los usas). Vuelve a desplegar.
3. Permite que tu Ollama acepte peticiones desde la web de Vercel (CORS). En Windows
   (PowerShell):
   ```powershell
   setx OLLAMA_ORIGINS "https://<tu-app>.vercel.app"
   ```
   Si necesitas varios orígenes, sepáralos con comas. Después **cierra Ollama desde la
   bandeja del sistema y vuelve a abrirlo** para que lea la variable.
   En macOS: `launchctl setenv OLLAMA_ORIGINS "https://<tu-app>.vercel.app"` y reinicia Ollama.
4. Comprueba la configuración de CORS:
   ```powershell
   curl.exe -i -X OPTIONS http://localhost:11434/api/chat `
     -H "Origin: https://<tu-app>.vercel.app" `
     -H "Access-Control-Request-Method: POST"
   ```
   La respuesta debe ser `204 No Content` con la cabecera
   `Access-Control-Allow-Origin: https://<tu-app>.vercel.app`. Si no aparece esa cabecera,
   Ollama no ha leído `OLLAMA_ORIGINS`.

## Limitaciones

- **Cada visitante usa su propio Ollama.** La web de Vercel solo puede debatir con Demos si
  quien la abre tiene Ollama abierto en su ordenador, con el modelo descargado y
  `OLLAMA_ORIGINS` configurado. Para cualquier otra persona, Demos falla y se muestra un
  mensaje que indica qué revisar.
- **Navegadores.** Chrome, Edge y Firefox permiten que una página `https` llame a
  `http://localhost`, porque tratan localhost como un contexto seguro. Las versiones recientes
  de Chrome pueden pedir permiso de *acceso a la red local*, y hay que aceptarlo. Safari, y
  Brave con los escudos activos, suelen bloquearlo.
- **Qué se ve en el navegador:** la URL y el modelo de Ollama, y el system prompt de Demos.
  No son secretos. Las API keys de OpenAI y Mistral **no** salen del servidor.
- **Alternativa** para que la app pública use siempre *tu* Ollama: exponerlo con un túnel
  (cloudflared o ngrok) o en un servidor propio, y llamarlo desde una ruta del servidor con la
  URL del túnel. Conviene protegerlo con un token o un proxy, para que no pueda usarlo
  cualquiera.

## Endpoint `POST /api/debate` (orquestación en el servidor)

Además de la web, hay un endpoint que coordina todo el debate en el servidor y devuelve JSON.
**Está pensado para ejecutarse en local** (`npm run dev`): el servidor llama a Ollama en
`OLLAMA_HOST` (por defecto `http://localhost:11434`), algo que desde Vercel no es posible.

- **A = DeepSeek** (`deepseek-r1:8b`, Ollama local) y **B = OpenAI** (`gpt-4.1-mini`).
  Cada modelo recibe su perfil como system prompt, el perfil del otro y todo lo dicho hasta
  ese momento.
- Al terminar, **DeepSeek recibe el diálogo completo** y devuelve una síntesis con
  `acuerdos`, `desacuerdos` y `cuestion_abierta`.
- Código: [app/api/debate/route.ts](app/api/debate/route.ts) (validación y errores),
  [lib/orchestrator.ts](lib/orchestrator.ts) (turnos y síntesis),
  [lib/providers.ts](lib/providers.ts) (llamadas con timeout),
  [lib/profiles.ts](lib/profiles.ts) (perfiles y prompt de síntesis).

### Petición y respuesta

```json
{ "pregunta": "¿Debería reducirse la semana laboral a 4 días?",
  "perfiles": { "ollama": "analista", "openai": "extremista" },
  "rondas": 2 }
```

Perfiles: `analista`, `extremista`, `pragmatico`, `idealista`. `perfiles` y `rondas` (1–5)
son opcionales; por defecto `analista` / `extremista` y 2 rondas.

```json
{ "pregunta": "...", "perfiles": {...}, "rondas": 2, "duracion_ms": 101402,
  "turnos": [ { "n": 1, "ronda": 1, "participante": "ollama",
                "modelo": "ollama/deepseek-r1:8b", "perfil": "analista", "texto": "..." }, ... ],
  "sintesis": { "modelo": "ollama/deepseek-r1:8b",
                "acuerdos": [], "desacuerdos": ["..."], "cuestion_abierta": "..." } }
```

### Errores

| Caso | HTTP | Cuerpo |
| --- | --- | --- |
| Pregunta vacía, perfil desconocido, `rondas` fuera de rango, JSON roto | 400 | `{ error, errores: [...] }` (todos a la vez, **sin llamar a ningún modelo**) |
| Falta `OPENAI_API_KEY` | 500 | `{ error }` |
| Ollama u OpenAI no accesibles o responden con error | 502 | `{ error, proveedor, tipo: "unreachable" \| "http" }` |
| Un proveedor tarda demasiado | 504 | `{ error, proveedor, tipo: "timeout" }` |

Timeouts configurables: `OLLAMA_TIMEOUT_MS` (180 000 por defecto) y `OPENAI_TIMEOUT_MS`
(60 000). Las API keys solo se leen del entorno del servidor (`.env.local` / Vercel).

## Pruebas (cómo repetirlas)

Con `npm run dev` y Ollama arrancado. En PowerShell usa `curl.exe` y guarda el body en un
archivo (`--data-binary "@body.json"`) para evitar problemas de comillas.

**1. Validación** (todas responden 400 en milisegundos):

```bash
curl -X POST localhost:3000/api/debate -H "Content-Type: application/json" -d '{"pregunta":"   "}'
curl -X POST localhost:3000/api/debate -H "Content-Type: application/json" \
  -d '{"pregunta":"¿Edad de voto a 16?","perfiles":{"openai":"anarquista"}}'
```

Resultado real:
`{"error":"Petición inválida.","errores":["Perfil desconocido para «openai»: \"anarquista\". Válidos: analista, extremista, pragmatico, idealista."]}`

**2. Efecto de cambiar un perfil.** Misma pregunta (*¿Debería reducirse la semana laboral a
4 días?*), A = `analista` en ambos casos, y solo cambia el perfil de B:

```bash
curl -X POST localhost:3000/api/debate -H "Content-Type: application/json" \
  -d '{"pregunta":"¿Debería reducirse la semana laboral a 4 días?","perfiles":{"ollama":"analista","openai":"extremista"}}'
# repetir con "openai":"pragmatico"
```

| | B = `extremista` | B = `pragmatico` |
| --- | --- | --- |
| Tono de B | «¡Ja! … el sueño ingenuo de los débiles», trabajo duro y autoridad | Pide datos, pruebas piloto y enfoque por sectores |
| Respuesta de A | Rebate: la productividad no depende de las horas | Coincide y añade la desigualdad entre sectores |
| `acuerdos` | `[]` | 2: decidir con datos y de forma gradual y sectorial |
| `desacuerdos` | 2: bienestar y evidencia (A) frente a disciplina y fortaleza nacional (B) | `[]` |
| `cuestion_abierta` | ¿Priorizar el bienestar social o la fortaleza nacional y el trabajo duro? | ¿Cómo implementarlo con datos sectoriales sólidos? |

**Por qué cambia:** el perfil es el system prompt de B. El extremista no cede y polariza, así
que la síntesis no encuentra acuerdos. El pragmático busca puntos intermedios y A coincide con
él, así que la síntesis solo encuentra acuerdos. El analista (A) es el mismo en las dos
pruebas, pero también cambia, porque responde a lo que dice B.

**3. Fallo y recuperación de Ollama.**

```powershell
# Parar Ollama (cerrar el icono de la bandeja y el proceso ollama.exe) y llamar:
curl.exe -X POST localhost:3000/api/debate -H "Content-Type: application/json" --data-binary "@body.json"
```

Resultado real, **502 en 0,01 s**:
`{"error":"No se pudo conectar con Ollama en http://localhost:11434. Arranca Ollama (ollama serve) y comprueba que el modelo deepseek-r1:8b está descargado.","proveedor":"ollama","tipo":"unreachable"}`

Al volver a arrancarlo (`ollama serve`), la misma petición vuelve a responder 200. La primera
tras reiniciar es la más lenta, porque Ollama tiene que cargar el modelo (5,5 GB) en memoria.
Si supera `OLLAMA_TIMEOUT_MS` responde **504** (`"tipo":"timeout"`), y basta con repetirla.

> **Nota:** con Ollama 0.40.19, `deepseek-r1` razona siempre antes de contestar, aunque se pida
> `think: false`. Por eso cada turno tarda entre 10 y 40 s y un debate de 2 rondas, unos
> 100–120 s.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
