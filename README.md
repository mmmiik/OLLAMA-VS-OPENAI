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

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
