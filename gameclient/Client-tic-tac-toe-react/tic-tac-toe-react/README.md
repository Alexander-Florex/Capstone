# Tic-Tac-Toe React — Cliente online multiplayer

Cliente web del capstone de Networking. Juego Tic-Tac-Toe multiplayer online en tiempo real construido con React 18, Vite 5 y SignalR. Conecta con el backend [GameAPI](../../../gameapi/GameAPI/) para presencia de usuarios, invitaciones, partidas sincronizadas y chat.

## Características

- **Autenticación JWT** — pantalla de registro y login con token almacenado en `sessionStorage`.
- **Lobby en tiempo real** — lista de usuarios en línea actualizada por WebSocket.
- **Sistema de invitaciones** — host invita, guest acepta o rechaza; la partida se crea en MongoDB automáticamente.
- **Tablero sincronizado** — cada movimiento se propaga al rival vía SignalR.
- **Chat in-game** — mensajes dentro de la partida, limitados a 300 caracteres por el servidor.
- **Algoritmo del cuadrado mágico** — detección de victoria matemática: tres celdas que suman 15.
- **Dashboard de administrador** — visible sólo para usuarios con rol `admin`, muestra usuarios online, partidas activas, top 10 de ganadores y métricas diarias.
- **Manejo de abandono** — si un jugador abandona, el rival recibe el evento `GameAbandoned` y es declarado ganador.
- **Historial de sesión** — estadísticas de partidas jugadas, ganadas y empates.
- **Responsive** — optimizado para móvil, tablet y escritorio.
- **Vite + HMR** — builds rápidos y recarga en caliente en desarrollo.
- **Dockerizado** — imágenes separadas para dev y producción (Nginx).

## Cuadrado mágico

El tablero 3×3 se etiqueta con un cuadrado mágico donde cada fila, columna y diagonal suma 15:

```
2  7  6
9  5  1
4  3  8
```

Esto simplifica la detección de victoria: basta con verificar si algún subconjunto de 3 movimientos del jugador suma 15. No hacen falta tablas de líneas ganadoras.

## Requisitos

- Node.js 18 o superior
- npm
- Backend GameAPI corriendo (ver [`gameapi/GameAPI/README.md`](../../../gameapi/GameAPI/README.md))

## Configuración

Crear `.env` en la raíz del cliente:

```env
VITE_API_URL=http://localhost:5000
```

En modo desarrollo, Vite configura un proxy automático que redirige `/api` y `/hubs` a `http://localhost:5000`, así que la variable puede dejarse vacía localmente. En producción es obligatoria y debe apuntar al backend desplegado — por ejemplo:

```env
VITE_API_URL=https://capstone-production-da91.up.railway.app
```

## Ejecución

### Modo desarrollo

```bash
npm install
npm run dev
```

App disponible en `http://localhost:3000`.

### Build de producción

```bash
npm run build
npm run preview
```

Los archivos finales quedan en `dist/`.

### Con Docker

**Desarrollo (HMR + volumen montado):**
```bash
docker compose -f compose.yml up dev
```
Disponible en `http://localhost:3000`.

**Producción (Nginx sirviendo la build):**
```bash
docker compose -f compose.yml up prod -d
```
Disponible en `http://localhost:8080`.

**Detener:**
```bash
docker compose -f compose.yml down
```

### Manualmente con docker

```bash
# Desarrollo
docker build -f Dockerfile.dev -t tic-tac-toe:dev .
docker run -p 3000:3000 -v $(pwd):/app -v /app/node_modules tic-tac-toe:dev

# Producción
docker build -t tic-tac-toe:prod .
docker run -p 8080:80 tic-tac-toe:prod
```

## Estructura del proyecto

```
tic-tac-toe-react/
├── src/
│   ├── App.jsx                       # Router por estado (auth → lobby → game → admin)
│   ├── index.js                      # Entry point
│   ├── store.js                      # Átomos Jotai: auth, users, game, chat, stats
│   ├── styles.css
│   ├── gameLogic.js                  # Utilidades del cuadrado mágico
│   ├── components/
│   │   ├── AuthScreen.jsx            # Registro y login
│   │   ├── Lobby.jsx                 # Usuarios online + enviar invitación
│   │   ├── InvitationModal.jsx       # Recibir invitación (aceptar/rechazar)
│   │   ├── Game.jsx                  # Contenedor principal de la partida
│   │   ├── GameBoard.jsx             # Tablero 3x3
│   │   ├── GameHeader.jsx            # Cabecera con info de partida
│   │   ├── GameStatus.jsx            # Estado del juego (turno/ganador)
│   │   ├── PlayersInfo.jsx           # Info de ambos jugadores
│   │   ├── PlayerCard.jsx            # Tarjeta individual de jugador
│   │   ├── PlayerRegistration.jsx    # Formulario de registro
│   │   ├── Chat.jsx                  # Chat in-game
│   │   ├── SessionStats.jsx          # Estadísticas de la sesión
│   │   ├── GamesHistory.jsx          # Historial de partidas
│   │   ├── AdminDashboard.jsx        # Panel de administrador
│   │   └── GameStateDebug.jsx        # Debug del estado para desarrollo
│   ├── hooks/
│   │   ├── useSocket.jsx             # Conecta con SignalR y expone handlers
│   │   └── useGameLogic.jsx          # Lógica de movimientos y victoria
│   └── services/
│       ├── apiService.js             # Llamadas REST al backend
│       ├── socketService.js          # Conexión SignalR y binding de eventos
│       └── gameService.js            # Lógica de negocio del tablero
├── index.html
├── vite.config.js                    # Config con proxy /api y /hubs a :5000
├── Dockerfile                        # Build de producción (Nginx)
├── Dockerfile.dev                    # Build de desarrollo (Vite HMR)
├── compose.yml                       # Orquestación dev + prod
├── nginx.conf                        # Configuración de Nginx en producción
├── netlify.toml                      # Redirects SPA para Netlify
├── package.json
└── README.md                         # este archivo
```

## Flujo de la aplicación

1. **AuthScreen** — el usuario se registra (`POST /api/users`) o inicia sesión (`POST /api/users/login`). El JWT recibido se guarda en `sessionStorage` y en el átomo `authAtom`.
2. **Conexión SignalR** — al quedar autenticado, `useSocket` abre la conexión WebSocket a `/hubs/game` pasando el JWT como `access_token`.
3. **Lobby** — se muestra la lista de usuarios conectados (evento `UsersUpdated`). El usuario hace click en uno para invitarlo (`SendInvitation`).
4. **InvitationModal** — el usuario invitado ve el modal (evento `InvitationReceived`) y decide aceptar (`AcceptInvitation`) o rechazar (`RejectInvitation`).
5. **Game** — al aceptarse la invitación, ambos reciben `GameStarted` con los datos de la partida. El tablero se renderiza y los movimientos se sincronizan con `MakeMove` / `MoveMade`.
6. **Chat** — ambos pueden enviar mensajes dentro de la partida (`SendMessage` / `MessageReceived`).
7. **Fin de partida** — cuando alguien gana, empata o abandona (`AbandonGame` / `GameAbandoned`), se actualizan las estadísticas y el historial local.
8. **AdminDashboard** — si el usuario tiene rol `admin`, en lugar del lobby ve el dashboard con métricas agregadas (`GET /api/admin/dashboard`).

## Comunicación con el backend

| Operación                         | Canal      | Endpoint / método                       |
|-----------------------------------|------------|-----------------------------------------|
| Registro                          | REST       | `POST /api/users`                       |
| Login                             | REST       | `POST /api/users/login`                 |
| Listar histórico del jugador      | REST       | `GET /api/gameplays/jugador/{userId}`   |
| Dashboard admin                   | REST       | `GET /api/admin/dashboard`              |
| Presencia en línea                | SignalR    | evento `UsersUpdated`                   |
| Invitar                           | SignalR    | `SendInvitation`                        |
| Aceptar invitación                | SignalR    | `AcceptInvitation`                      |
| Movimiento                        | SignalR    | `MakeMove`                              |
| Chat                              | SignalR    | `SendMessage` / `MessageReceived`       |
| Abandonar                         | SignalR    | `AbandonGame`                           |

El JWT se envía:
- En llamadas REST como cabecera `Authorization: Bearer <token>`.
- En la conexión SignalR como query param `?access_token=<token>` (SignalR JS no permite cabeceras personalizadas al abrir un WebSocket).

## Reglas del juego

1. Dos jugadores se registran y se conectan; el anfitrión (host) envía una invitación al invitado (guest) desde el lobby.
2. El host juega primero (marca X).
3. Cada celda del tablero tiene un valor del cuadrado mágico.
4. Gana el primero que seleccione tres celdas cuyos valores sumen 15.
5. Si se llenan las nueve celdas sin victoria, es empate.
6. Cualquiera puede abandonar — el rival gana automáticamente.

## Despliegue en Netlify

El `netlify.toml` configura:

- Build con `npm run build`.
- Publicación del directorio `dist/`.
- Redirect SPA: todas las rutas sirven `index.html` (necesario para que el routing de React funcione en URLs profundas).

En las variables de entorno de Netlify hay que configurar `VITE_API_URL` apuntando al backend de Railway.
