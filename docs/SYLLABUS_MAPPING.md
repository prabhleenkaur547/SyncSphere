# 5th Semester Web Development Syllabus Mapping

This document maps the syllabus topics to implemented project features. MongoDB is an optional backend so the project remains runnable with its existing JSON-file database.

---

## Unit 1: Web Fundamentals (18 Sessions, 15% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **HTML, CSS, Web Basics, Dev Tools** | Modern semantic HTML5 markup, responsive layouts, Tailwind CSS typography, accessibility, and high-DPI canvas handling. | [`client/index.html`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/index.html), [`client/src/index.css`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/index.css) |
| **Git / GitHub Setup** | Monorepo structure, `.gitignore`, modular separation of client and server. | [`.gitignore`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/.gitignore), [`package.json`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/package.json) |
| **JavaScript Fundamentals, DOM, Events** | Event-driven UI, keyboard shortcuts (Ctrl+B, Ctrl+I), drag & drop canvas interactions, custom mouse pointer math. | [`client/src/components/Whiteboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/components/Whiteboard.jsx), [`client/src/components/DocumentEditor.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/components/DocumentEditor.jsx) |
| **ES6 Basics & Modules** | Native ES Modules (`import`/`export`), arrow functions, destructuring, spread operators, object property shorthand. | Across entire codebase (`"type": "module"`) |
| **Async JavaScript, Fetch API, Promises, async/await** | Asynchronous HTTP requests, Promise pipelines, async document exports, WebSocket asynchronous event dispatching. | [`client/src/services/api.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/services/api.js) |
| **NPM, Node Basics, Modules, Package.json** | Modular package architecture, npm scripts (`start`, `dev`, `test`, `build`), semantic versioning dependencies. | [`package.json`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/package.json), [`server/package.json`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/package.json), [`client/package.json`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/package.json) |

---

## Unit 2: Node.js Fundamentals and Core Modules (20 Sessions, 17% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **Node.js Setup, REPL, Global Objects** | Server startup and process uptime reporting; the `repl` npm script opens Node's interactive REPL. | [`server/src/server.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/server.js), [`server/package.json`](../server/package.json) |
| **Event Loop Lifecycle** | Asynchronous service startup and periodic snapshot compaction run through Node's event loop. | [`server/src/server.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/server.js) |
| **Modules: CommonJS vs ES Modules** | Application uses ECMAScript Modules; a runnable comparison imports a CommonJS `require` module from ESM. | [`server/src/examples/modules-demo.js`](../server/src/examples/modules-demo.js), [`server/src/examples/legacy-path.cjs`](../server/src/examples/legacy-path.cjs) |
| **File System (`fs`, `fs/promises`) & Path (`path`)** | Persistent file-based document, snapshot, and binary update storage engine; atomic writes using temp files and rename. | [`server/src/db/store.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/db/store.js) |
| **Streams (`stream`) & Buffers (`Buffer`)** | Streaming document exports (Markdown, HTML, JSON) via `Readable.from` and `Transform` stream pipeline; raw binary Yjs update buffer manipulation. | [`server/src/services/exportService.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/services/exportService.js), [`server/src/services/snapshotService.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/services/snapshotService.js) |
| **HTTP Module, Creating Server, Req/Res** | `http.createServer(app)` handles HTTP requests and upgrades protocol to WebSocket (`server.on('upgrade')`). | [`server/src/server.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/server.js), [`server/src/sync/collabServer.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/sync/collabServer.js) |
| **Events, EventEmitter** | Custom `WorkspaceEventBus` extending `EventEmitter` to decouple real-time sync, snapshot triggers, and pub/sub events. | [`server/src/utils/eventBus.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/utils/eventBus.js) |
| **Error Handling** | Process-level handlers for `uncaughtException` and `unhandledRejection`, centralized Express error handling middleware. | [`server/src/server.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/server.js#L140-L150), [`server/src/middleware/errorHandler.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/errorHandler.js) |

---

## Unit 3: Frontend Development Basics & Node.js Debugging (18 Sessions, 15% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **Advanced JavaScript, Async/Await, JSON** | Client API layer utilizing native `fetch()`, JSON payload serialization, async state synchronization. | [`client/src/services/api.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/services/api.js) |
| **Tailwind Basics & Component Styling** | Modern utility-first Tailwind CSS design system with dark mode toggle, typography plugin, and glassmorphic panels. | [`client/tailwind.config.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/tailwind.config.js), [`client/src/index.css`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/index.css) |
| **Reusable UI Components** | Modular components: `Navbar`, `OfflineBadge`, `PresenceAvatars`, `DocumentEditor`, `Whiteboard`, `CommentsPanel`, `VersionHistory`, `ShareModal`. | [`client/src/components/`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/components/) |
| **Frontend Polishing & UI/UX** | Smooth collaborative caret animations, optimistic offline indicators, multi-color sticky notes, pan/zoom canvas, and an eraser that removes shared whiteboard elements. | [`client/src/components/Whiteboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/components/Whiteboard.jsx), [`client/src/utils/eraser.js`](../client/src/utils/eraser.js) |
| **Debugging Node Apps & Logging** | Dual logging system: Morgan HTTP combined request stream logger + structured JSON logger writing to `logs/app.log`. | [`server/src/utils/logger.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/utils/logger.js) |

---

## Unit 4: Express.js and REST APIs (16 Sessions, 14% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **Express Setup, Middleware, Routing** | Modular router configuration, body parsing (`express.json({ limit: '10mb' })`, `urlencoded`), static serving. | [`server/src/server.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/server.js) |
| **Route Params & Query Params** | Route params (`/api/documents/:id`, `/api/documents/:id/comments/:commentId`), query params (`?type=doc&starred=true`). | [`server/src/routes/doc.routes.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/routes/doc.routes.js) |
| **REST API Design & CRUD Endpoints** | Complete REST architecture for Documents, Workspaces, Comments, and Version History Snapshots. | [`server/src/controllers/`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/controllers/) |
| **Status Codes & Error Handling Middleware** | Accurate HTTP status codes (200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 500 Internal Error). | [`server/src/middleware/errorHandler.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/errorHandler.js) |
| **Validation & Sanitization** | Custom validation middleware checking email regex, password strength, string lengths, and sanitizing input. | [`server/src/middleware/validator.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/validator.js) |
| **Authentication: JWT & Password Hashing** | Secure password hashing with `bcryptjs` (salt rounds: 10), JWT signing and verification with expiration. | [`server/src/controllers/auth.controller.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/controllers/auth.controller.js) |
| **Auth Middleware & Protected Routes** | `authenticate` and `optionalAuthenticate` middlewares extracting Bearer token and attaching authenticated user. | [`server/src/middleware/auth.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/auth.js) |
| **Role-Based Access Control (RBAC)** | Granular permissions hierarchy: `owner` (4) > `editor` (3) > `commenter` (2) > `viewer` (1). | [`server/src/middleware/rbac.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/rbac.js) |
| **File Upload with Multer** | Disk storage engine, unique filenames, 5MB size limit, mime-type whitelist (JPEG, PNG, GIF, WebP, SVG, PDF). | [`server/src/middleware/upload.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/upload.js) |
| **Testing APIs with Postman / Insomnia** | Automated 17-test integration suite + complete importable Postman collection. | [`server/tests/run-tests.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/tests/run-tests.js), [`docs/POSTMAN_COLLECTION.json`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/docs/POSTMAN_COLLECTION.json) |

---

## Unit 5: MongoDB and Mongoose (18 Sessions, 15% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **MongoDB Setup and CRUD** | Optional MongoDB connection selected with `MONGODB_URI`; generic storage adapter supports create/read/update/delete while retaining the default JSON-file backend. | [`server/src/db/mongoStore.js`](../server/src/db/mongoStore.js), [`.env.example`](../.env.example) |
| **Schemas, Models, Validation** | Mongoose schemas define required fields, enums, lengths, numeric bounds, defaults, and a unique email index for users. | [`server/src/models/mongoose.js`](../server/src/models/mongoose.js) |
| **Queries, Relationships, Populate** | References connect users, workspaces, documents, comments, snapshots, and updates; virtual owner relations can be populated. The document `visibleTo` static demonstrates a MongoDB query. | [`server/src/models/mongoose.js`](../server/src/models/mongoose.js) |
| **Embedding, Indexes, Middleware, Virtuals, Statics, Methods** | Permissions and replies use embedded schemas; compound indexes support workspace/document lookups; email normalization middleware, display-name/owner virtuals, `findByEmail`/`visibleTo` statics, `publicProfile`/`roleFor` methods are implemented. | [`server/src/models/mongoose.js`](../server/src/models/mongoose.js) |
| **Aggregation and Error Handling** | `workspaceSummary` demonstrates a `$match` / `$group` / `$sort` aggregation pipeline; database validation errors are wired through the shared Express error handler. | [`server/src/models/mongoose.js`](../server/src/models/mongoose.js), [`server/src/middleware/errorHandler.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/middleware/errorHandler.js) |

---

## Unit 6: React Fundamentals (18 Sessions, 12% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **Components, Props, State, JSX** | Pages and reusable components receive props and use functional React components with JSX and local state. | [`client/src/pages/`](../client/src/pages/), [`client/src/components/`](../client/src/components/) |
| **Hooks, Context, Reducer, Custom Hooks** | Authentication uses Context and `useReducer`; UI and collaboration use `useState`, `useEffect`, and the custom `useCollabDoc` hook. | [`client/src/context/AuthContext.jsx`](../client/src/context/AuthContext.jsx), [`client/src/hooks/useCollabDoc.js`](../client/src/hooks/useCollabDoc.js) |
| **Forms, Events, Conditional Rendering, Lists and Keys** | Login/register and document controls use controlled inputs and event handlers; views are conditional and mapped lists use stable keys. | [`client/src/pages/LoginPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/pages/LoginPage.jsx), [`client/src/pages/RegisterPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/pages/RegisterPage.jsx) |
| **React Router, Parameters, Nested Routes** | Nested `/doc/:documentId` routes use route parameters while hash-based routing preserves shareable `#/doc/:documentId` links; login/register and not-found redirects are handled too. | [`client/src/App.jsx`](../client/src/App.jsx), [`client/src/main.jsx`](../client/src/main.jsx) |
| **Styling** | Tailwind utilities and project CSS provide responsive layouts, themes, and component styling. | [`client/tailwind.config.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/tailwind.config.js), [`client/src/index.css`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/index.css) |

---

## Unit 7: Full-Stack Integration (18 Sessions, 8% Weightage)

| Syllabus Requirement | Project Implementation | File / Code Reference |
| :--- | :--- | :--- |
| **React and Node/Express Integration** | Client requests use Fetch against Express; Vite proxies REST, uploads, and WebSocket traffic during development. | [`client/src/services/api.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/services/api.js), [`client/vite.config.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/vite.config.js) |
| **CORS, Environment, Authentication and Protected Routes** | Express CORS and dotenv-based server configuration, JWT-backed auth context, token persistence, and authenticated API / client views. | [`server/src/server.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/src/server.js), [`client/src/context/AuthContext.jsx`](../client/src/context/AuthContext.jsx), [`client/src/App.jsx`](../client/src/App.jsx) |
| **CRUD, Loading/Error States, Testing and Debugging** | Dashboard and editor call REST CRUD APIs, display request states, and use server logs; API integration and Mongoose model tests are available. | [`client/src/pages/DashboardPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/client/src/pages/DashboardPage.jsx), [`server/tests/run-tests.js`](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/server/tests/run-tests.js), [`server/tests/mongoose-models.test.js`](../server/tests/mongoose-models.test.js) |
| **ESLint** | ESLint with recommended JavaScript rules and React Hooks checks is configured for client and server source. | [`.eslintrc.json`](../.eslintrc.json), [`server/package.json`](../server/package.json) |
