# gameapi

Backend del capstone de Networking — API REST combinada con un hub de SignalR para soportar un juego Tic-Tac-Toe multiplayer online en tiempo real.

El proyecto .NET vive en [`GameAPI/`](./GameAPI/). Este README funciona como punto de entrada al repositorio; la documentación técnica detallada (endpoints, contratos del hub, configuración, modelos) está en [`GameAPI/README.md`](./GameAPI/README.md).

## Qué ofrece

- **API REST** para registro de usuarios, login con emisión de JWT, CRUD de usuarios y consulta histórica de partidas.
- **Hub SignalR** (`/hubs/game`) para presencia en línea, sistema de invitaciones, movimientos sincronizados y chat in-game.
- **Autenticación JWT** con claims de rol (`admin` / `player`) y política `AdminOnly` para endpoints administrativos.
- **Persistencia en MongoDB** con colecciones separadas para usuarios, partidas y log de eventos.
- **Swagger UI** expuesto para explorar y probar la API interactivamente.

## Stack

- ASP.NET Core 8.0
- MongoDB 7.x (driver oficial 2.24)
- SignalR
- JWT Bearer + BCrypt.Net-Next
- Swashbuckle (Swagger / OpenAPI)

## Inicio rápido

La forma más simple es levantar todo con Docker Compose, que incluye MongoDB y el cliente React:

```bash
cd GameAPI
docker compose up --build
```

- API REST: `http://localhost:5000`
- Swagger UI: `http://localhost:5000/swagger`
- MongoDB: `localhost:27017`

Para ejecución manual con `dotnet run` y la referencia completa de endpoints REST y métodos del hub, ver [`GameAPI/README.md`](./GameAPI/README.md).

## Estructura

```
gameapi/
├── GameAPI/
│   ├── Controllers/        # UsersController, GameplaysController, AdminController
│   ├── Hubs/               # GameHub (SignalR)
│   ├── Services/           # Acceso a MongoDB (UserService, GameplayService, EventLogService, OnlineUsersService)
│   ├── Models/             # Entidades y DTOs
│   ├── Program.cs          # Configuración de DI, JWT, CORS, SignalR, Swagger
│   ├── appsettings.json
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── railway.toml        # Configuración de despliegue en Railway
└── README.md               # este archivo
```

## Despliegue

El archivo `GameAPI/railway.toml` configura el despliegue automático en Railway:

- Construcción desde el `Dockerfile`.
- Healthcheck en `/api/users` con timeout de 300 segundos.
- Política de reinicio `on_failure` con hasta 3 reintentos.

Las variables de entorno (`MongoDBSettings__ConnectionString`, `JwtSettings__SecretKey`, `AllowedOrigins`, etc.) se configuran en el panel de Railway.