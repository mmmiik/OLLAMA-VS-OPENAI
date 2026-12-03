# The Machine Times · Mesa de debate IA con avatares BoopFace

Dos IAs debaten una pregunta en **3 rondas (6 intervenciones)** y una tercera las modera. La
interfaz es un periódico, *The Machine Times*: la pregunta es el titular, las IAs son las
«fotos» de portada y la conclusión de la moderadora es la sección de Opinión.

Cada IA tiene un **avatar [BoopFace](https://www.npmjs.com/package/boopface)**. En cada
intervención el modelo elige **qué expresión** pone su avatar, el servidor la valida y la
interfaz la reproduce en el avatar correcto al avanzar o retroceder por el debate.

| Papel | Modelo | Dónde se ejecuta | Avatar |
| --- | --- | --- | --- |
| Participante | **OpenAI** (`gpt-4.1-mini`) | Servidor → API de OpenAI | Ámbar, cabeza redonda |
| Participante | **Mistral** (`mistral-small-latest`) | Servidor → API de Mistral | Azul, cabeza cuadrada |
| Moderadora | **DeepSeek** (`deepseek-r1:8b` vía Ollama) | Tu ordenador (el navegador llama a tu Ollama) | Verde, cabeza intermedia, etiqueta «Moderadora» |

Stack: Next.js 16 (App Router), React 19, Tailwind CSS 4, BoopFace 0.9 (`boopface/lite`).

## Entrega 0614: avatares y expresiones

### Identidad de los avatares
Los tres comparten **un estilo común**: vista 3D, ojos oscuros iguales y el mismo marco de
«foto de prensa» hundido. Cada uno tiene **rasgos propios**: el color de su modelo y la forma
de la cabeza (`setHeadRoundness`: 100 OpenAI, 0 Mistral, 50 DeepSeek). El nombre aparece
siempre junto al avatar, y DeepSeek lleva además la etiqueta **Moderadora**. La configuración
está en [lib/mesa.ts](lib/mesa.ts) (`IDENTIDAD`).

### Cada modelo elige su expresión
Los participantes responden **solo con JSON** (`response_format: json_object`):

```json
{ "texto": "Lo que dice en su turno…", "expresion": "wary" }
```

El *system prompt* ([lib/personalities.ts](lib/personalities.ts)) incluye el catálogo de 28
expresiones y una guía de cuándo usar cada una, con matices por personalidad (la escéptica
tiende a `wary`, `inspect`, `refuse` y usa `affirm` ante una evidencia convincente).

### Validación en el servidor
[lib/expresiones.ts](lib/expresiones.ts) contiene el catálogo (`EXPRESIONES`) y la validación:

| Lo que devuelve el modelo | Resultado |
| --- | --- |
| `expresion` del catálogo | Se usa tal cual |
| `expresion` que no existe (p. ej. `"bailar"`) | `idle` (reposo), **el texto se conserva** y se guarda `expresion_recibida: "bailar"` |
| Sin `expresion` | `idle`, texto conservado, `expresion_recibida: null` |
| JSON roto o sin `texto` | Se usa la respuesta completa como texto y `idle` |

Quién habla (`modelo`), con qué personalidad (`personalidad`) y la versión del modelo
(`version`) **los añade el servidor** a partir de la configuración, nunca de la respuesta del
modelo. Cuando la expresión no era válida, la interfaz lo indica en la firma del turno:
*«propuso «bailar», no está en el catálogo → reposo»*.

La expresión de DeepSeek se valida igual: el navegador recibe su respuesta de Ollama y la
envía a [`POST /api/moderacion`](app/api/moderacion/route.ts), que la valida en el servidor.

### Reproducción
[components/times/boop-avatar.tsx](components/times/boop-avatar.tsx) llama a
`avatar.play(turno.expresion)` en el avatar de `turno.modelo` cada vez que cambia el turno
visible: al avanzar, al retroceder, al filtrar o al pulsar un turno en el índice o en la
rejilla. `wake` solo funciona si el avatar está dormido del todo, así que si hace falta
primero se duerme y luego despierta; después de `sleep` se reinicia antes de la siguiente
expresión.

### Edición especial: prueba de las 28 expresiones
El botón **«Edición especial · 28 expresiones»** de la cabecera carga 29 turnos de ejemplo
([lib/edicion-especial.ts](lib/edicion-especial.ts)) en **la misma portada y con la misma
lógica de reproducción** que el debate real:

- 28 turnos, uno por expresión, repartidos entre los tres avatares (OpenAI 11, Mistral 10,
  DeepSeek 7, que termina con `sleep` y `wake`).
- Un turno 29 que propone `"bailar"`. Pasa por la misma función de validación del servidor
  (`parseIntervencion`) y se muestra en reposo, con el texto intacto y el aviso.

### Catálogo

| id | Nombre | id | Nombre | id | Nombre | id | Nombre |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `idle` | Reposo | `affirm` | Asentir | `think` | Pensar | `love` | Amor |
| `bored` | Aburrido | `success` | Éxito | `ponder` | Cavilar | `wink` | Guiño |
| `waiting-spin` | Espera · giro | `failure` | Fallo | `bow` | Reverencia | `smug` | Presumido |
| `waiting-wrap` | Espera · vuelta | `wary` | Recelo | `angry` | Enfado | `bounce` | Rebote |
| `waiting-wave` | Espera · ola | `inspect` | Examinar | `refuse` | Negar | `smug-bounce` | Rebote presumido |
| `input` | Escribiendo | `observe` | Observar | `shake` | Apartar la vista | `dizzy` | Mareo |
| `surprise` | Sorpresa | `random` | Azar | `sleep` | Dormir | `wake` | Despertar |

## Diseño

- **Fondo:** vídeo de páginas de libro a pantalla completa, fijo, desenfocado y con poco
  contraste, con un velo del tono del papel encima para que no compita con el contenido.
- **El periódico** (1268 px de ancho máximo) domina la página: hoja de papel con grano,
  sombra en los bordes y dos hojas de debajo que asoman. Blanco y negro; **el color solo lo
  llevan las IAs**.
- **Neumorfismo sutil sobre papel:** marcos de foto y titular hundidos, botones en relieve,
  botón activo hundido.
- **Portada en tres columnas:** índice de turnos · foto con OpenAI y Mistral cara a cara, el
  titular (la pregunta) y el artículo del turno · DeepSeek Moderadora. Debajo, **Las
  intervenciones** (rejilla de tarjetas) y **Opinión** (la conclusión, en bloque negro).
- **Tipografía:** Oswald (cabecera y titulares) y Merriweather (texto).

### Accesibilidad
- **Quién habla se identifica sin animación:** firma «Por OpenAI», pastilla «● Habla», borde
  del color del modelo y el otro avatar atenuado y en gris.
- **Movimiento reducido** (`prefers-reduced-motion`): BoopFace lo respeta solo y el texto
  aparece completo en lugar de escribirse.
- El texto que «se escribe solo» está entero para los lectores de pantalla.
- Navegación completa con teclado (← → cambian de turno) y foco visible.
- Pantalla estrecha (375 px): una sola columna, índice como tira horizontal y sin
  desplazamiento horizontal.

## Uso

- **Configurar el debate en la portada:** la pregunta se escribe en el titular y la
  personalidad de cada IA se elige en el pie de su foto.
- **Navegar:** Anterior / Siguiente, contador «Turno 2 de 6», filtro Todos / OpenAI /
  Mistral, Reproducir / Pausar (un turno cada 5 s) y clic en el índice o en la rejilla.
- **Edición especial:** botón de la cabecera; «Volver al debate» para salir.

> **Estado actual:** la portada aún muestra un **debate de ejemplo** al pulsar «Imprimir
> edición» (`lib/muestra.ts`). Las rutas del debate real (`/api/turnos` y `/api/moderacion`)
> ya devuelven las expresiones validadas; falta conectar la portada a ellas.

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

## Arquitectura

```
Navegador ──▶ POST /api/turnos ──▶ OpenAI ⇄ Mistral         (servidor: API keys)
    │            └─ NDJSON: un turno por línea {texto, expresion validada, modelo, …}
    │
    ├──(fetch directo)──▶ Ollama http://localhost:11434/api/chat   (DeepSeek modera)
    │
    └──▶ POST /api/moderacion   (valida la conclusión y la expresión de DeepSeek)
```

| Archivo | Qué hace |
| --- | --- |
| [app/api/turnos/route.ts](app/api/turnos/route.ts) | Valida la petición, ejecuta las 3 rondas en modo JSON, valida cada expresión y envía los turnos en NDJSON |
| [app/api/moderacion/route.ts](app/api/moderacion/route.ts) | Valida la respuesta cruda de DeepSeek (síntesis + expresión) |
| [lib/expresiones.ts](lib/expresiones.ts) | Catálogo de 28 expresiones, `validarExpresion`, `parseIntervencion` |
| [lib/mesa.ts](lib/mesa.ts) | `Turno`, `IDENTIDAD` de los tres hablantes, historial de cada participante |
| [lib/personalities.ts](lib/personalities.ts) | Las 8 personalidades y las instrucciones de formato y expresión |
| [lib/synthesis.ts](lib/synthesis.ts) | Prompt de la moderadora y `parseModeracion` |
| [lib/providers.ts](lib/providers.ts) | Llamadas a OpenAI y Mistral con timeout y modo JSON |
| [lib/stream.ts](lib/stream.ts) | `streamTurns()` (lee el NDJSON) y `moderate()` (Ollama + `/api/moderacion`) |
| [lib/edicion-especial.ts](lib/edicion-especial.ts) | Los 29 turnos de la edición especial |
| [components/times/](components/times/) | El periódico: cabecera, índice, artículo principal, columna de la moderadora, rejilla, opinión y avatar |

### ¿Por qué Ollama se llama desde el navegador?

Una ruta `/api/...` desplegada en Vercel se ejecuta en un servidor de Vercel, y para ese código
`localhost:11434` es la propia máquina de Vercel, donde no hay ningún Ollama. Tu Ollama solo es
«localhost» para el navegador de tu ordenador. Por eso OpenAI y Mistral van por el servidor y
la moderación la pide el navegador, que después envía la respuesta a `/api/moderacion` para
validarla en el servidor.

### Nota sobre DeepSeek y Ollama

Con Ollama 0.40.19, `deepseek-r1` ignora `think: false` y puede razonar varios minutos. Para
evitarlo, `moderate()` empieza la respuesta del modelo con un bloque de razonamiento vacío
(`<think></think>`), y así contesta en 10–30 s. No se combina con el parámetro `format`,
porque esa mezcla hace fallar a Ollama; el JSON se pide en el prompt.

## API

### `POST /api/turnos`

```json
{ "pregunta": "¿Debería prohibirse el uso de IA en las pruebas prácticas de programación?",
  "perfiles": { "openai": "analitica", "mistral": "esceptica" } }
```

Respuesta `200`, `application/x-ndjson`, una línea por evento:

```json
{"tipo":"turno","turno":{"n":1,"ronda":1,"modelo":"openai","personalidad":"analitica","texto":"...","expresion":"think","version":"gpt-4.1-mini"}}
{"tipo":"turno","turno":{"n":2,"ronda":1,"modelo":"mistral","personalidad":"esceptica","texto":"...","expresion":"wary","version":"mistral-small-latest"}}
...
{"tipo":"fin"}
```

Si la expresión no era válida, el turno lleva `"expresion":"idle"` y `"expresion_recibida"`.

| Caso | Respuesta |
| --- | --- |
| Pregunta vacía o con solo espacios, más de 500 caracteres, personalidad desconocida, `perfiles` ausente o JSON roto | `400` `{ error, errores: [...] }`, sin llamar a ningún modelo |
| Falta `OPENAI_API_KEY` o `MISTRAL_API_KEY` | `500` `{ error }` |
| Un proveedor falla o tarda más de 60 s a mitad del debate | última línea `{"tipo":"error","error","proveedor","tipo_error"}` |

### `POST /api/moderacion`

```json
{ "respuesta": "<texto crudo devuelto por DeepSeek>" }
```

| Caso | Respuesta |
| --- | --- |
| JSON legible con expresión válida | `200` `{ acuerdos, desacuerdos, cuestion_abierta, expresion }` |
| Expresión inválida o ausente | `200` con `expresion: "idle"` y `expresion_recibida` |
| Respuesta con prefijo `<think>…</think>` | `200` (se ignora el texto alrededor del JSON) |
| Sin JSON legible | `422` `{ error }` |
| Body vacío, no JSON o más de 20 000 caracteres | `400` `{ error }` |

### Pruebas realizadas

- `/api/moderacion` con los seis casos de la tabla anterior: todos responden como se indica
  (con `"bailar"` → `idle` y `expresion_recibida: "bailar"`, texto intacto).
- Debate real por `/api/turnos`: OpenAI eligió `think`, `think`, `bow`; Mistral (escéptica)
  `inspect`, `inspect`, `shake`, con el texto limpio.
- Edición especial recorrida con Playwright en Chrome, escuchando el evento `action-state` de
  cada avatar: los 28 turnos reproducen su expresión en el avatar correcto, también hacia
  atrás, y el turno 29 queda en reposo con el aviso. Sin errores en consola.
- 1440 px y 375 px, con y sin `prefers-reduced-motion`: sin desplazamiento horizontal.
- `npm run typecheck` y `npm run lint` sin errores.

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
   Abre http://localhost:3000. En local Ollama ya acepta peticiones desde `localhost`.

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
3. Permite que tu Ollama acepte peticiones desde la web de Vercel (CORS). En Windows:
   ```powershell
   setx OLLAMA_ORIGINS "https://<tu-app>.vercel.app,http://localhost:3000"
   ```
   Después **reinicia Ollama** (`ollama serve`) para que lea la variable.
4. Comprueba la configuración de CORS:
   ```powershell
   curl.exe -i -X OPTIONS http://localhost:11434/api/chat `
     -H "Origin: https://<tu-app>.vercel.app" `
     -H "Access-Control-Request-Method: POST"
   ```
   Debe responder `204 No Content` con `Access-Control-Allow-Origin: https://<tu-app>.vercel.app`.

## Limitaciones

- **Cada visitante usa su propio Ollama.** El debate entre OpenAI y Mistral funciona para
  cualquiera; la conclusión solo aparece si quien abre la página tiene Ollama arrancado, el
  modelo descargado y `OLLAMA_ORIGINS` configurado.
- **Navegadores:** Chrome, Edge y Firefox permiten que una página `https` llame a
  `http://localhost`. Chrome puede pedir permiso de *acceso a la red local*. Safari y Brave
  con escudos suelen bloquearlo.
- **DeepSeek de 8B** varía entre ejecuciones y a veces atribuye una idea al participante
  equivocado. Conviene leer la conclusión junto a las intervenciones.
- **Vídeo de fondo:** el archivo actual es una vista previa con marca de agua; hay que
  sustituirlo por la versión con licencia antes de publicar.

---

# Entregas anteriores

## 0613 · personalidades y moderadora

Misma pregunta, cambiando solo una personalidad (OpenAI `analitica` en los dos debates):

| | Mistral `esceptica` | Mistral `conciliadora` |
| --- | --- | --- |
| Primera respuesta de Mistral | «Vaya, qué conveniente que la IA se autojustifique… ¿Acaso permitiríamos calculadoras en exámenes de aritmética básica?» | «Entiendo perfectamente tu enfoque, OpenAI. Coincido en que el problema no es la IA en sí… Propongo un punto intermedio» |
| Cómo responde OpenAI | Defiende su postura y rebate la analogía de las calculadoras | «Concuerdo con tu propuesta» y entre los dos diseñan un examen en dos fases |
| Conclusión de DeepSeek | **0 acuerdos y 5 desacuerdos** | **6 acuerdos y 2 desacuerdos** |

La personalidad es el *system prompt* de Mistral: la escéptica polariza el debate y la
conciliadora busca terreno común; OpenAI, sin cambiar de personalidad, responde distinto
porque reacciona a lo que oye.

## Endpoint `POST /api/debate` (orquestación en el servidor)

Se conserva en el repositorio. Coordina todo el debate en el servidor y devuelve JSON. **Está
pensado para ejecutarse en local**: el servidor llama a Ollama en `OLLAMA_HOST`, algo que desde
Vercel no es posible.

- **A = DeepSeek** (Ollama local) y **B = OpenAI**. Al terminar, DeepSeek devuelve una síntesis
  con `acuerdos`, `desacuerdos` y `cuestion_abierta`.
- Código: [app/api/debate/route.ts](app/api/debate/route.ts),
  [lib/orchestrator.ts](lib/orchestrator.ts), [lib/profiles.ts](lib/profiles.ts).

```json
{ "pregunta": "¿Debería reducirse la semana laboral a 4 días?",
  "perfiles": { "ollama": "analista", "openai": "extremista" },
  "rondas": 2 }
```

| Caso | HTTP | Cuerpo |
| --- | --- | --- |
| Pregunta vacía, perfil desconocido, `rondas` fuera de rango, JSON roto | 400 | `{ error, errores: [...] }` sin llamar a ningún modelo |
| Falta `OPENAI_API_KEY` | 500 | `{ error }` |
| Ollama u OpenAI no accesibles o con error | 502 | `{ error, proveedor, tipo: "unreachable" \| "http" }` |
| Un proveedor tarda demasiado | 504 | `{ error, proveedor, tipo: "timeout" }` |

Timeouts: `OLLAMA_TIMEOUT_MS` (180 000) y `OPENAI_TIMEOUT_MS` (60 000).

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
