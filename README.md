# Capstone — Tic-Tac-Toe Online Multiplayer

Proyecto final de la materia de Networking (Jala University). Juego de Tic-Tac-Toe multiplayer online en tiempo real, construido como demostrador práctico de los conceptos del curso: modelo OSI, TCP y WebSockets, HTTP/REST, autenticación por tokens y comunicación bidireccional servidor-cliente.

El repositorio está organizado como monorepo con dos subproyectos independientes:

- **[gameapi/](./gameapi/)** — Backend en ASP.NET Core 8 con MongoDB y SignalR.
- **[gameclient/](./gameclient/)** — Cliente web. Contiene dos implementaciones: la versión React 18 (principal, con multiplayer online) y una versión Vue 3 heredada con multiplayer local.

## Arquitectura

```
┌──────────────────┐      HTTPS / REST       ┌──────────────────────┐
│  Cliente React   │ ──────────────────────▶ │                      │
│  Jotai + Vite 5  │ ◀──── WebSocket ─────── │   GameAPI            │
│  + SignalR JS    │      (SignalR Hub)      │   ASP.NET Core 8     │
└──────────────────┘                         │                      │
                                             │   ┌──────────────┐   │
                                             │   │  MongoDB     │   │
                                             │   │  Users       │   │
                                             │   │  Gameplays   │   │
                                             │   │  EventLog    │   │
                                             │   └──────────────┘   │
                                             └──────────────────────┘
```

El cliente mantiene dos canales con el servidor:

1. **REST sobre HTTP** para operaciones sin estado: registro, login, consultas administrativas, histórico de partidas.
2. **WebSocket sobre SignalR** para el juego en tiempo real: presencia de usuarios conectados, invitaciones, movimientos sincronizados entre rivales, chat durante la partida.

El JWT emitido por `/api/users/login` se transmite por cabecera `Authorization: Bearer` en las llamadas REST y como query param `?access_token=...` en el handshake de WebSocket — SignalR usa este patrón porque el navegador no permite cabeceras personalizadas al abrir un WebSocket.

## Conceptos de red demostrados

| Concepto              | Dónde se aplica en el proyecto                                         |
|-----------------------|------------------------------------------------------------------------|
| Modelo OSI            | Separación entre capa de presentación (React), aplicación (HTTP/WS) y transporte (TCP). |
| TCP                   | Transporte subyacente tanto del canal REST como del WebSocket.         |
| HTTP / REST           | CRUD de usuarios, login, endpoints de administración, histórico de partidas. |
| WebSocket             | Canal persistente y bidireccional gestionado por SignalR Hub.          |
| Autenticación JWT     | Firmado con HMAC-SHA256, claims de `sub`, `email`, `name` y `role`, expiración configurable. |
| Hashing               | BCrypt para contraseñas en MongoDB (nunca se almacenan en claro).      |
| CORS                  | Orígenes permitidos configurables por `AllowedOrigins` en `appsettings.json` o variable de entorno. |

## Stack

**Backend** (`gameapi/`)
- ASP.NET Core 8.0
- MongoDB.Driver 2.24
- SignalR
- JWT Bearer (`Microsoft.AspNetCore.Authentication.JwtBearer`)
- BCrypt.Net-Next
- Swashbuckle (Swagger / OpenAPI)

**Frontend React** (`gameclient/Client-tic-tac-toe-react/`)
- React 18
- Vite 5
- Jotai (state management atómico)
- @microsoft/signalr (cliente WebSocket)

**Infraestructura**
- Docker y docker-compose para desarrollo local
- Netlify para el frontend en producción
- Railway para el backend + MongoDB en producción

## Ejecución local

### Opción A — Docker Compose (recomendada)

Levanta API, MongoDB y cliente React en un solo comando:

```bash
cd gameapi/GameAPI
docker compose up --build
```

Servicios expuestos:

| Servicio      | URL local                         |
|---------------|-----------------------------------|
| Cliente React | http://localhost:3000             |
| API REST      | http://localhost:5000             |
| Swagger UI    | http://localhost:5000/swagger     |
| MongoDB       | localhost:27017                   |

### Opción B — Ejecución manual

**Requisitos:** .NET 8 SDK, Node.js 18 o superior, MongoDB 7+.

Terminal 1 — Backend:
```bash
cd gameapi/GameAPI
dotnet restore
dotnet run
```

Terminal 2 — Cliente React:
```bash
cd gameclient/Client-tic-tac-toe-react/tic-tac-toe-react
npm install
npm run dev
```

El cliente usa el proxy de Vite hacia `http://localhost:5000` en modo desarrollo, por lo que la variable `VITE_API_URL` puede quedar vacía.

## Despliegue en producción

**Frontend (Netlify).** El `netlify.toml` de la raíz configura la publicación del cliente React. Apunta al backend de Railway mediante `.env.production`:

```env
VITE_API_URL=https://capstone-production-da91.up.railway.app
```

**Backend (Railway).** Railway detecta automáticamente el `railway.toml` de `gameapi/GameAPI/` y construye el contenedor a partir del `Dockerfile`. Variables de entorno críticas a configurar en el panel de Railway:

- `MongoDBSettings__ConnectionString` — URI de la instancia de MongoDB.
- `MongoDBSettings__DatabaseName` — nombre de la base de datos.
- `JwtSettings__SecretKey` — clave secreta JWT (mínimo 32 caracteres).
- `AllowedOrigins` — lista separada por comas de orígenes permitidos para CORS.

## Estructura del repositorio

```
capstone/
├── gameapi/                         # Backend (sub-repo)
│   ├── GameAPI/                     # Proyecto ASP.NET Core
│   └── README.md
├── gameclient/                      # Clientes web (sub-repo)
│   ├── Client-tic-tac-toe-react/    # Cliente principal (online)
│   ├── Client-tic-tac-toe-vue/      # Cliente heredado (local)
│   └── README.md
├── netlify.toml                     # Configuración de despliegue del frontend
└── README.md                        # este archivo
```

## Funcionalidades principales

- Registro y login con contraseñas hasheadas (BCrypt).
- Lista de usuarios conectados en tiempo real.
- Sistema de invitaciones host-guest para iniciar partida.
- Tablero sincronizado entre ambos jugadores vía SignalR.
- Detección de victoria con algoritmo del cuadrado mágico (filas, columnas y diagonales suman 15).
- Chat dentro de la partida.
- Manejo de abandono: si un jugador se desconecta, el rival es declarado ganador.
- Dashboard de administración con usuarios online, partidas activas, top 10 de ganadores y métricas diarias.
- Log de eventos persistido en MongoDB para auditoría.