# GameAPI

API REST + Hub SignalR en ASP.NET Core 8.0 para el capstone de Networking — Tic-Tac-Toe multiplayer online en tiempo real sobre MongoDB.

## Características

- **REST API** para CRUD de usuarios, login con JWT, consulta de partidas y endpoints administrativos.
- **Hub SignalR** (`/hubs/game`) para presencia en línea, sistema de invitaciones, movimientos sincronizados y chat in-game.
- **Autenticación JWT** con claims de rol (`admin` / `player`) y política `AdminOnly`.
- **Contraseñas hasheadas con BCrypt** antes de persistir en MongoDB.
- **Event log** persistido en MongoDB para auditoría (conexiones, partidas iniciadas, movimientos, abandonos).
- **Swagger UI** para explorar y probar la API interactivamente.
- **CORS configurable** por variable de entorno o `appsettings.json`.

## Requisitos

- [.NET 8.0 SDK](https://dotnet.microsoft.com/download)
- [MongoDB 7+](https://www.mongodb.com/try/download/community) (o una instancia en la nube como Atlas)

## Configuración

Editar `appsettings.json` con la cadena de conexión a MongoDB y la configuración JWT:

```json
{
  "MongoDBSettings": {
    "ConnectionString": "mongodb://localhost:27017",
    "DatabaseName": "GameDB"
  },
  "JwtSettings": {
    "SecretKey": "Una_Clave_Secreta_Super_Segura_con_Minimo_32_Caracteres_123456789",
    "Issuer": "GameAPI",
    "Audience": "GameAPI",
    "ExpireMinutes": 60
  },
  "AllowedOrigins": "http://localhost:3000,http://localhost:5173"
}
```

En producción, estas propiedades se pasan como variables de entorno usando el formato de doble guión bajo: `MongoDBSettings__ConnectionString`, `JwtSettings__SecretKey`, `AllowedOrigins`, etc.

## Ejecución

### Con Docker Compose (recomendado)

Levanta la API, MongoDB y el cliente React en un solo comando:

```bash
docker compose up --build
```

- API: `http://localhost:5000`
- Swagger: `http://localhost:5000/swagger`
- Cliente: `http://localhost:3000`
- MongoDB: `localhost:27017`

### Con dotnet CLI

```bash
dotnet restore
dotnet run
```

La API queda disponible en `http://localhost:5000` y Swagger en `http://localhost:5000/swagger`.

## Endpoints REST

### Users — `/api/users`

| Método | Ruta                  | Auth      | Descripción                                |
|--------|-----------------------|-----------|--------------------------------------------|
| POST   | `/api/users`          | Público   | Registrar usuario nuevo                    |
| POST   | `/api/users/login`    | Público   | Autenticar y obtener JWT                   |
| GET    | `/api/users`          | Público   | Listar todos los usuarios                  |
| GET    | `/api/users/{id}`     | Público   | Obtener usuario por ID                     |
| PUT    | `/api/users/{id}`     | JWT       | Actualizar usuario                         |
| DELETE | `/api/users/{id}`     | JWT       | Eliminar usuario                           |

**Registro:**

```http
POST /api/users
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@mail.com",
  "password": "miPassword123"
}
```

**Login:**

```http
POST /api/users/login
Content-Type: application/json

{
  "email": "jane@mail.com",
  "password": "miPassword123"
}
```

Respuesta (200 OK):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
  "user": {
    "id": "679930f8e9a1234567890abc",
    "name": "Jane Doe",
    "email": "jane@mail.com",
    "role": "player",
    "registerDate": "2026-04-20T04:00:00Z"
  }
}
```

El `token` devuelto se usa en los siguientes endpoints como cabecera `Authorization: Bearer <token>` y en la conexión SignalR como query param `?access_token=<token>`.

### Gameplays — `/api/gameplays`

| Método | Ruta                               | Descripción                               |
|--------|------------------------------------|-------------------------------------------|
| GET    | `/api/gameplays`                   | Listar todas las partidas                 |
| GET    | `/api/gameplays/{id}`              | Obtener partida por ID                    |
| GET    | `/api/gameplays/jugador/{userId}`  | Obtener partidas de un jugador            |
| POST   | `/api/gameplays`                   | Crear partida manualmente                 |
| PUT    | `/api/gameplays/{id}`              | Actualizar estado de partida              |
| DELETE | `/api/gameplays/{id}`              | Eliminar partida                          |

> En el flujo normal multiplayer online, las partidas se crean automáticamente desde el Hub SignalR cuando un usuario acepta una invitación, no por POST directo.

### Admin — `/api/admin` (requiere rol `admin`)

| Método | Ruta                                | Descripción                              |
|--------|-------------------------------------|------------------------------------------|
| GET    | `/api/admin/dashboard`              | Métricas agregadas del sistema           |
| GET    | `/api/admin/users`                  | Listar usuarios con su rol               |
| PATCH  | `/api/admin/users/{id}/role`        | Cambiar rol (`admin` / `player`)         |

Respuesta del dashboard:
```json
{
  "onlineUsers": [...],
  "onlineCount": 3,
  "activeGames": [...],
  "activeGamesCount": 1,
  "totalGames": 47,
  "completedGames": 42,
  "drawsCount": 8,
  "gamesToday": 5,
  "totalUsers": 12,
  "topPlayers": [{ "userId": "...", "name": "...", "wins": 9 }, ...]
}
```

## Hub SignalR — `/hubs/game`

Canal WebSocket autenticado para el juego en tiempo real. El cliente debe conectarse pasando el JWT:

```javascript
const connection = new signalR.HubConnectionBuilder()
  .withUrl('http://localhost:5000/hubs/game', {
    accessTokenFactory: () => jwtToken
  })
  .build();
```

### Cliente → Servidor

| Método                                 | Parámetros                                              | Descripción                                              |
|----------------------------------------|---------------------------------------------------------|----------------------------------------------------------|
| `SendInvitation(targetUserId)`         | ID del usuario a invitar                                | Envía invitación a otro jugador en línea                 |
| `AcceptInvitation(hostUserId)`         | ID del anfitrión                                        | Acepta invitación y crea la partida en MongoDB           |
| `RejectInvitation(hostUserId)`         | ID del anfitrión                                        | Rechaza invitación                                       |
| `MakeMove(gameplayId, json, result, nextTurnId)` | ID partida, estado JSON, resultado, próximo turno | Registra un movimiento y notifica al rival               |
| `AbandonGame(gameplayId)`              | ID de la partida                                        | Abandona — el rival es declarado ganador                 |
| `SendMessage(gameplayId, text)`        | ID partida, texto (máx 300 caracteres)                  | Envía mensaje de chat dentro de la partida               |

### Servidor → Cliente

| Evento                     | Payload                                               | Descripción                                           |
|----------------------------|-------------------------------------------------------|-------------------------------------------------------|
| `UsersUpdated`             | Lista de usuarios online                              | Se emite cuando alguien se conecta o desconecta       |
| `InvitationReceived`       | `{ hostUserId, hostUserName }`                        | Llega al invitado cuando el host envía invitación     |
| `InvitationAccepted`       | `GameStartDto` completo                               | Llega al host cuando el guest acepta                  |
| `InvitationRejected`       | Nombre del guest                                      | Llega al host cuando el guest rechaza                 |
| `GameStarted`              | `GameStartDto` completo                               | Llega al guest al momento de iniciar partida          |
| `MoveMade`                 | `{ gameplayId, currentPositionsJson, matchResult, nextPlayerTurnId }` | Llega al rival tras cada movimiento   |
| `GameAbandoned`            | Nombre del que abandonó                               | Llega al ganador cuando el rival abandona             |
| `MessageReceived`          | `{ gameplayId, senderId, senderName, text, sentAt }`  | Mensaje de chat recibido                              |
| `Error`                    | Mensaje de error (string)                             | Errores de validación del hub                         |

### Estado de partida (`currentPositions`)

El estado se serializa como JSON con esta forma:

```json
{
  "hostPlayerMoves": [2, 7, 6],
  "guestPlayerMoves": [9, 5],
  "winningLine": [2, 7, 6]
}
```

Los valores son los números del cuadrado mágico que el jugador ha seleccionado. `winningLine` contiene los tres números que suman 15 cuando hay victoria.

## Estructura del proyecto

```
GameAPI/
├── Controllers/
│   ├── UsersController.cs        # Registro, login (JWT), CRUD usuarios
│   ├── GameplaysController.cs    # CRUD y consulta de partidas
│   └── AdminController.cs        # Dashboard y gestión de roles (AdminOnly)
├── Hubs/
│   └── GameHub.cs                # Presencia, invitaciones, movimientos, chat
├── Services/
│   ├── UserService.cs            # Acceso a colección users
│   ├── GameplayService.cs        # Acceso a colección gameplays
│   ├── OnlineUsersService.cs     # Registro en memoria de conexiones SignalR
│   └── EventLogService.cs        # Log de eventos en MongoDB
├── Models/
│   ├── User.cs, UserDto.cs, UserResponseDto.cs, LoginDto.cs, LoginResponseDto.cs
│   ├── Gameplay.cs, GameplayDto.cs, GameplayResponseDto.cs
│   ├── HubModels.cs              # DTOs del Hub: InvitationDto, GameStartDto, MoveResultDto, ChatMessageDto
│   ├── EventLog.cs               # Tipos de evento y documento de log
│   └── MongoDBSettings.cs
├── Program.cs                    # Configuración: DI, JWT, CORS, SignalR, Swagger
├── appsettings.json
├── Dockerfile
├── docker-compose.yml
└── railway.toml                  # Configuración de despliegue en Railway
```

## Seguridad

- Contraseñas hasheadas con BCrypt antes de almacenarse.
- Validación de formato de email y unicidad en registro.
- JWT firmado con HMAC-SHA256, con claims de `sub`, `email`, `name`, `role` y expiración configurable.
- Política `AdminOnly` que requiere claim de rol `admin` para endpoints administrativos.
- El Hub SignalR valida que quien envía un movimiento es efectivamente uno de los dos participantes de la partida.
- CORS con lista de orígenes permitidos, no wildcard (necesario porque SignalR usa `AllowCredentials`).
- Clock skew cero — los JWT expiran exactamente cuando corresponde.

## Despliegue en Railway

El `railway.toml` configura:

- Construcción desde el `Dockerfile`.
- Healthcheck en `GET /api/users` con timeout de 300 segundos.
- Política de reinicio `on_failure` con hasta 3 reintentos.

Variables de entorno a configurar en el panel de Railway:

```env
MongoDBSettings__ConnectionString=mongodb+srv://user:pass@cluster.mongodb.net
MongoDBSettings__DatabaseName=GameDB
JwtSettings__SecretKey=<clave-de-al-menos-32-caracteres>
JwtSettings__Issuer=GameAPI
JwtSettings__Audience=GameAPI
JwtSettings__ExpireMinutes=60
AllowedOrigins=https://tu-frontend.netlify.app
```

## Tecnologías

- ASP.NET Core 8.0
- MongoDB.Driver 2.24
- Microsoft.AspNetCore.SignalR
- Microsoft.AspNetCore.Authentication.JwtBearer 8.0
- BCrypt.Net-Next 4.0.3
- Swashbuckle.AspNetCore (Swagger / OpenAPI)