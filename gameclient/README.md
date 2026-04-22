# gameclient

Clientes web para el Tic-Tac-Toe multiplayer del capstone de Networking. El repositorio contiene dos implementaciones independientes que permiten comparar frameworks y ver la evolución del proyecto desde una versión local hasta una versión online.

## Implementaciones disponibles

### [`Client-tic-tac-toe-react/`](./Client-tic-tac-toe-react/tic-tac-toe-react/) — Cliente principal (online)

Versión completa conectada al backend vía REST + SignalR. Es la que se despliega en producción (Netlify + Railway).

- React 18 + Vite 5
- Jotai para state management atómico
- `@microsoft/signalr` como cliente WebSocket
- Autenticación JWT, lobby con usuarios en línea, sistema de invitaciones, chat in-game, dashboard de administrador.
- Detección de victoria con el algoritmo del cuadrado mágico (suma 15).

Ver [`README del cliente React`](./Client-tic-tac-toe-react/tic-tac-toe-react/README.md) para detalles.

### [`Client-tic-tac-toe-vue/`](./Client-tic-tac-toe-vue/tic-tac-toe-vue/) — Implementación heredada (local)

Versión inicial del juego con multiplayer **local** — dos jugadores en el mismo dispositivo, sin backend ni conexión en tiempo real. Se mantiene como referencia de la evolución del proyecto.

- Vue 3 + Vite 5
- Pinia para state management
- Misma lógica de cuadrado mágico, sin autenticación ni red.

Ver [`README del cliente Vue`](./Client-tic-tac-toe-vue/tic-tac-toe-vue/README.md) para detalles.

## ¿Cuál usar?

| Caso de uso                            | Cliente recomendado |
|----------------------------------------|---------------------|
| Multiplayer online con backend         | React               |
| Demo local sin dependencias de red     | Vue                 |
| Despliegue en Netlify                  | React               |
| Comparativa didáctica React vs Vue     | Ambos               |

## Inicio rápido (cliente React)

```bash
cd Client-tic-tac-toe-react/tic-tac-toe-react
npm install
npm run dev
```

La app quedará en `http://localhost:3000`. Por defecto, Vite proxy redirige `/api` y `/hubs` a `http://localhost:5000`, por lo que la variable `VITE_API_URL` puede quedar vacía en el `.env` de desarrollo.

Para apuntar a un backend distinto (por ejemplo, el desplegado en Railway):

```env
VITE_API_URL=https://capstone-production-da91.up.railway.app
```

## Inicio rápido (cliente Vue)

```bash
cd Client-tic-tac-toe-vue/tic-tac-toe-vue
npm install
npm run dev
```

No requiere backend — funciona de forma autocontenida.

## Estructura

```
gameclient/
├── Client-tic-tac-toe-react/
│   └── tic-tac-toe-react/       # Cliente React + SignalR (online)
├── Client-tic-tac-toe-vue/
│   └── tic-tac-toe-vue/         # Cliente Vue (local)
└── README.md                    # este archivo
```