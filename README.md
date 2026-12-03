# Mesa de debate IA: OpenAI vs Mistral, con DeepSeek de moderadora

Escribes una pregunta, eliges **cómo argumenta cada participante** y dos IAs la debaten en
**3 rondas (6 intervenciones)**. Al terminar, DeepSeek, que se ejecuta en tu ordenador, lee el
debate y presenta **los acuerdos, los desacuerdos y una cuestión que queda abierta**.

| Papel | Modelo | Dónde se ejecuta |
| --- | --- | --- |
| Participante | **OpenAI** (`gpt-4.1-mini`) | Servidor → API de OpenAI |
| Participante | **Mistral** (`mistral-small-latest`) | Servidor → API de Mistral |
| Moderadora | **DeepSeek** (`deepseek-r1:8b` vía Ollama) | Tu ordenador (el navegador llama a tu Ollama) |

Stack: Next.js 16 (App Router), React 19, Tailwind CSS 4.

## Qué puede hacer el usuario

- **Elegir la personalidad de cada participante** con dos selectores independientes. Al
  cambiar la opción se muestra su descripción.
- **Recorrer el debate turno a turno** con *Anterior* y *Siguiente* (o con las flechas ← → del
  teclado), ver el contador «Turno 2 de 6» y **filtrar por participante** (Todos, OpenAI o
  Mistral). Cada intervención muestra quién habla, su personalidad y la ronda.
- **Reproducir y pausar**: avanza solo cada 5 s y se detiene en el último turno o al iniciar
  otro debate.
- **Ver las intervenciones mientras llegan**: la API las envía una a una, así que se pueden
  leer mientras DeepSeek prepara la conclusión.
- **Reintentar** si algo falla, conservando la pregunta y las personalidades. Si solo falla
  la conclusión (por ejemplo, porque Ollama estaba cerrado), *Reintentar conclusión* no repite
  los turnos.

Una pregunta vacía o con solo espacios no envía nada: el botón queda desactivado y aparece un
aviso. Mientras se genera el debate, el formulario está desactivado. Al iniciar otro debate se
reinician el turno, el filtro y la reproducción.

### Personalidades

| `id` | Personalidad | Cómo argumenta |
| --- | --- | --- |
| `analitica` | Analítica | Divide el problema en partes y explica los supuestos de su argumento. |
| `esceptica` | Escéptica | Cuestiona las afirmaciones, pide evidencias y busca contraejemplos. |
| `pragmatica` | Pragmática | Propone soluciones aplicables y explica cómo llevarlas a la práctica. |
| `creativa` | Creativa | Explora alternativas poco habituales y las ilustra con ejemplos. |
| `empatica` | Empática | Examina cómo afectaría cada decisión a las personas implicadas. |
| `estratega` | Estratega | Compara las consecuencias a corto y largo plazo y establece prioridades. |
| `pedagogica` | Pedagógica | Explica las ideas con ejemplos sencillos y preguntas que ayudan a entenderlas. |
| `conciliadora` | Conciliadora | Busca puntos en común y propone acuerdos entre posturas distintas. |

El navegador envía solo el `id`. El servidor valida que exista y aplica sus instrucciones
como *system prompt* del participante ([lib/personalities.ts](lib/personalities.ts)).

### Diseño y accesibilidad

- Neumorfismo sobre `#334155`: superficies del mismo tono con sombras claras y oscuras.
  La **configuración** es un panel hundido, cada **intervención** una tarjeta en relieve con el
  color de su participante, y la **conclusión** una tarjeta destacada con borde verde.
- Participantes identificados por nombre y por color: OpenAI en ámbar, Mistral en azul y
  DeepSeek en verde.
- Foco de teclado visible en todos los controles (anillo azul). Los botones desactivados se
  ven planos y translúcidos, con cursor de prohibido.
- Se puede completar un debate solo con el teclado. Funciona en pantallas de 375 px de ancho
  sin desplazamiento horizontal.

## Arquitectura

```
Navegador ──▶ POST /api/turnos ──▶ OpenAI ⇄ Mistral        (servidor: API keys)
    │            └─ NDJSON: un turno por línea, en cuanto está listo
    │
    └──(fetch directo)──▶ Ollama http://localhost:11434/api/chat   (DeepSeek modera)
```

- [app/api/turnos/route.ts](app/api/turnos/route.ts): valida la petición, ejecuta las 3 rondas
  y envía cada turno en streaming NDJSON.
- [lib/mesa.ts](lib/mesa.ts): participantes, tipos y el historial que recibe cada modelo (su
  personalidad, la del otro y todo lo dicho hasta ese momento).
- [lib/providers.ts](lib/providers.ts): llamadas a OpenAI y Mistral con timeout.
- [lib/stream.ts](lib/stream.ts): `streamTurns()` lee el NDJSON en el navegador y `moderate()`
  pide la conclusión a DeepSeek.
- [lib/synthesis.ts](lib/synthesis.ts): prompt de la moderadora y lectura de su JSON.
- [components/debate.tsx](components/debate.tsx): la Card. Usa
  [turn-viewer.tsx](components/turn-viewer.tsx), [personality-select.tsx](components/personality-select.tsx)
  y [synthesis-card.tsx](components/synthesis-card.tsx).

### ¿Por qué Ollama se llama desde el navegador?

Una ruta `/api/...` desplegada en Vercel se ejecuta en un servidor de Vercel. Para ese código,
`localhost:11434` es la propia máquina de Vercel, donde no hay ningún Ollama. Tu Ollama solo es
"localhost" para el navegador que se ejecuta en tu ordenador. Por eso OpenAI y Mistral van por
el servidor, y la moderación la pide el navegador.

### Nota sobre DeepSeek y Ollama

Con Ollama 0.40.19, `deepseek-r1` ignora `think: false` y puede razonar varios minutos antes
de contestar. Para evitarlo, `moderate()` empieza la respuesta del modelo con un bloque de
razonamiento vacío (`<think></think>`), y así contesta directamente en 10–30 s. No se combina
con el parámetro `format`, porque esa mezcla hace fallar a Ollama.

## API `POST /api/turnos`

```json
{ "pregunta": "¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?",
  "perfiles": { "openai": "analitica", "mistral": "esceptica" } }
```

Respuesta `200`, `application/x-ndjson`, una línea por evento:

```json
{"tipo":"turno","turno":{"n":1,"ronda":1,"participante":"openai","modelo":"openai/gpt-4.1-mini","perfil":"analitica","texto":"..."}}
{"tipo":"turno","turno":{"n":2,"ronda":1,"participante":"mistral","modelo":"mistral/mistral-small-latest","perfil":"esceptica","texto":"..."}}
...
{"tipo":"fin"}
```

| Caso | Respuesta |
| --- | --- |
| Pregunta vacía o con solo espacios, más de 500 caracteres, personalidad desconocida, `perfiles` ausente o JSON roto | `400` `{ error, errores: [...] }`, sin llamar a ningún modelo |
| Falta `OPENAI_API_KEY` o `MISTRAL_API_KEY` | `500` `{ error }` |
| Un proveedor falla o tarda más de 60 s a mitad del debate | última línea `{"tipo":"error","error","proveedor","tipo_error"}` |

## Prueba: misma pregunta, cambiando solo una personalidad

Pregunta: *¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?*
OpenAI es `analitica` en los dos debates, y solo cambia Mistral, de `esceptica` a
`conciliadora`.

```bash
curl -N -X POST localhost:3000/api/turnos -H "Content-Type: application/json" \
  -d '{"pregunta":"¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?","perfiles":{"openai":"analitica","mistral":"esceptica"}}'
# repetir con "mistral":"conciliadora"
```

| | Mistral `esceptica` | Mistral `conciliadora` |
| --- | --- | --- |
| Primera respuesta de Mistral | «Vaya, qué conveniente que la IA se autojustifique… ¿Acaso permitiríamos calculadoras en exámenes de aritmética básica?» | «Entiendo perfectamente tu enfoque, OpenAI. Coincido en que el problema no es la IA en sí… Propongo un punto intermedio» |
| Cómo responde OpenAI | Defiende su postura y rebate la analogía de las calculadoras | «Concuerdo con tu propuesta» y entre los dos diseñan un examen en dos fases |
| Final del debate | Mistral sigue pidiendo estudios y acusa a OpenAI de *argumentum ad ignorantiam* | Mistral cierra agradeciendo el «diálogo constructivo» |
| Conclusión de DeepSeek | **0 acuerdos y 5 desacuerdos** | **6 acuerdos y 2 desacuerdos** |
| Cuestión abierta | ¿Cómo diseñar pruebas que midan la competencia genuina sin la distorsión del uso de IA? | ¿Cómo garantizar la rigurosidad y evitar ambigüedades cuando se permite el uso de IA? |

**Por qué cambia:** la personalidad es el *system prompt* de Mistral. La escéptica pone a
prueba cada afirmación de OpenAI, así que el debate se polariza y la moderadora no encuentra
acuerdos. La conciliadora busca terreno común desde su primera intervención, y OpenAI, que no
ha cambiado de personalidad, responde de otra forma porque reacciona a lo que oye.

**Limitación:** DeepSeek es un modelo de 8B y su conclusión varía entre ejecuciones. En la
prueba con la escéptica atribuyó a OpenAI una idea que había dicho Mistral. En otra ejecución
con la conciliadora no encontró acuerdos. Conviene leer la conclusión junto a las
intervenciones.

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
2. En *Settings → Environment Variables* añade, para *Production*:

   | Variable | ¿Obligatoria? | Para qué |
   | --- | --- | --- |
   | `OPENAI_API_KEY` | Sí | Participante OpenAI |
   | `MISTRAL_API_KEY` | Sí | Participante Mistral |
   | `OPENAI_MODEL`, `MISTRAL_MODEL` | No | Cambiar de modelo |
   | `NEXT_PUBLIC_OLLAMA_URL`, `NEXT_PUBLIC_OLLAMA_MODEL` | No | Otra URL o modelo de Ollama |

   Vuelve a desplegar después de cambiarlas.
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

- **Cada visitante usa su propio Ollama.** En la web de Vercel, el debate entre OpenAI y Mistral
  funciona para cualquiera, pero la conclusión solo aparece si quien abre la página tiene
  Ollama arrancado en su ordenador, con el modelo descargado y `OLLAMA_ORIGINS` configurado.
  Si no, se muestra un mensaje que indica qué revisar y un botón para reintentar.
- **Navegadores.** Chrome, Edge y Firefox permiten que una página `https` llame a
  `http://localhost`, porque tratan localhost como un contexto seguro. Las versiones recientes
  de Chrome pueden pedir permiso de *acceso a la red local*, y hay que aceptarlo. Safari, y
  Brave con los escudos activos, suelen bloquearlo.
- **Qué se ve en el navegador:** la URL y el modelo de Ollama, y el prompt de la moderadora.
  No son secretos. Las API keys de OpenAI y Mistral **no** salen del servidor.
- **Alternativa** para que la app pública use siempre *tu* Ollama: exponerlo con un túnel
  (cloudflared o ngrok) o en un servidor propio, y llamarlo desde una ruta del servidor con la
  URL del túnel. Conviene protegerlo con un token o un proxy, para que no pueda usarlo
  cualquiera.

---

# Entrega anterior (0613)

Lo que sigue documenta la entrega anterior, que se conserva en el repositorio:
`POST /api/debate` (DeepSeek frente a OpenAI con síntesis, pensado para ejecutarse en local) y
las rutas `/api/openai` y `/api/mistral`.

## Endpoint `POST /api/debate` (orquestación en el servidor)

Endpoint que coordina todo el debate en el servidor y devuelve JSON.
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
