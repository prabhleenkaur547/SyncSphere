# SyncSphere: Real-Time Collaborative Workspace (Docs + Whiteboard)

> **Project 19 (Advanced • 110-140 Hours • Placement Showcase)**  
> Engineered to satisfy and demonstrate every topic from the **5th Semester Web Development Syllabus** (Units 1 to 4).

![Node.js](https://img.shields.io/badge/Node.js-v20.18-339933?logo=node.js)
![Express.js](https://img.shields.io/badge/Express.js-v4.21-000000?logo=express)
![React](https://img.shields.io/badge/React-v18.3-61DAFB?logo=react)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-38B2AC?logo=tailwind-css)
![CRDT](https://img.shields.io/badge/CRDT-Yjs%20Sync-blueviolet)
![Tests](https://img.shields.io/badge/Integration%20Tests-21%20Passed-success)

---

## 🌟 Executive Summary

**SyncSphere** is a high-performance real-time collaboration suite where multiple users can edit rich-text documents and a shared infinite-canvas whiteboard simultaneously with live cursors, presence avatars, inline comment threads, and compacted version history.

Unlike naive collaboration tools that rely on **Last-Write-Wins (LWW)** and suffer from lost updates, SyncSphere is powered by **Conflict-free Replicated Data Types (CRDTs via Yjs)**. Edits converge mathematically and deterministically without locking, even after hours of offline editing.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Clients["Collaborative Clients (Browser)"]
        UserA["Browser A (TipTap / Whiteboard)"]
        UserB["Browser B (TipTap / Whiteboard)"]
        UserC["Browser C (Offline Mode / IndexedDB)"]
    end

    subgraph Transport["Real-Time Sync & REST Transport"]
        WS["WebSocket Server (/collab/:docId)<br/>(JWT Upgrade Handshake)"]
        REST["Express REST API (/api/*)<br/>(Auth, Documents, Comments, Snapshots)"]
    end

    subgraph BackendCore["Node.js Engine & Core Modules"]
        EB["WorkspaceEventBus (EventEmitter)"]
        Streams["ExportService (Readable/Transform Streams)"]
        Compactor["Snapshot Compaction Worker"]
        PubSub["PubSub Service (Redis / In-Memory Adapter)"]
    end

    subgraph Storage["Persistence Layer"]
        FSStore["JSON File Store (default)"]
        MongoStore["Optional MongoDB / Mongoose Store"]
        BinarySnapshots["CRDT Binary Snapshots & Update Logs"]
        UploadsDir["Multer Local Media Uploads"]
    end

    UserA <-->|y-websocket sync protocol| WS
    UserB <-->|y-websocket sync protocol| WS
    UserC -.->|Local Persistence| IDB[(Browser IndexedDB)]
    UserC <==>|Auto-Reconcile on reconnect| WS

    UserA -->|HTTP REST + Bearer JWT| REST
    UserB -->|HTTP REST + Bearer JWT| REST

    WS --> Compactor
    WS <--> PubSub
    REST --> EB
    REST --> Streams
    Compactor --> BinarySnapshots
    REST --> FSStore
    REST -. MONGODB_URI set .-> MongoStore
    REST --> UploadsDir
```

---

## 🎓 5th Semester Web Development Syllabus Coverage

| Syllabus Unit | Sessions & Weightage | Core Concepts Covered in Codebase |
| :--- | :--- | :--- |
| **Unit 1: Web Fundamentals** | 18 Sessions (15%) | Modern ES6 Modules, Promises, async/await pipelines, DOM events, semantic HTML5, NPM `package.json` management. |
| **Unit 2: Node.js Core Modules** | 20 Sessions (17%) | `http` server & upgrade protocol, `fs`/`fs/promises` atomic I/O, `path` resolution, `stream` (Readable, Transform, pipeline), `Buffer` binary encoding (UTF8, Base64, Hex), `EventEmitter` event bus, Event Loop lifecycle phases. |
| **Unit 3: Frontend & Debugging** | 18 Sessions (15%) | React 18, Tailwind CSS design system, reusable component architecture, TipTap rich text, interactive Whiteboard canvas, Morgan HTTP stream logger, structured file logging (`logs/app.log`). |
| **Unit 4: Express.js & REST APIs** | 16 Sessions (14%) | Express routing, route/query params, custom middlewares (`auth`, `rbac`, `validator`, `errorHandler`), JWT tokens, bcrypt password hashing, RBAC (Owner, Editor, Commenter, Viewer), Multer file uploads, Postman test collection. |
| **Unit 5: MongoDB & Mongoose** | 18 Sessions (15%) | Optional MongoDB backend selected with `MONGODB_URI`; validated schemas, references, embedded permissions/replies, indexes, virtuals, methods, statics, middleware, and query/populate examples. The default JSON store remains available without MongoDB. |
| **Unit 6: React Fundamentals** | 18 Sessions (12%) | Functional components, props/state, `useState`, `useEffect`, `useContext`, `useReducer`, controlled forms, conditional rendering, lists/keys, custom hooks, and React Router routes/params. |
| **Unit 7: Full-Stack Integration** | 18 Sessions (8%) | React + Express through Fetch, Vite development proxies, CORS, environment-based configuration, auth context/JWT, protected routes, loading/error states, CRUD, and integration/model tests. |

---

## ⚡ Key Features

1. **Rich-Text Document Editor (TipTap / ProseMirror + Yjs)**
   - Headings (H1, H2, H3), lists, tables, code blocks, blockquotes, inline images.
   - Remote collaboration cursors showing collaborator names and colors in real-time.
2. **Infinite-Canvas Whiteboard**
   - Freehand brush with stroke smoothness, eraser, shapes (rectangles, circles, arrows, lines).
   - Editable sticky notes and text cards with synchronized state over `Y.Array`.
   - Pan, zoom, color palette, and multi-user live pointers.
3. **Offline-First & Auto-Reconciliation**
   - Uses `y-indexeddb` to save updates locally if internet drops.
   - Automatically synchronizes deltas via Yjs 2-step state vector protocol on reconnect with zero lost characters.
4. **Discussions & Inline Comments**
   - Threaded discussions anchored to text selections.
   - Reply chains, resolve/reopen status, and author permissions.
5. **Compacted Version History Snapshots**
   - Periodic snapshot compaction engine that prevents update logs from growing unbounded.
   - Capture named milestone snapshots and restore to any version with one click.
6. **Streaming Document Exports**
   - Streams documents into Markdown (`.md`), standalone HTML (`.html`), or JSON (`.json`) utilizing Node.js streaming pipelines (`Readable.from` $\to$ `Transform` $\to$ `res`).

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- Node.js v18+ and npm installed (portable Node v20 LTS is included in `.tools/node`).
- MongoDB is optional; the application uses its JSON-file store by default.

### 2. Install dependencies
```powershell
npm install --prefix server
npm install --prefix client
```

### 3. Run the Full-Stack Application
```powershell
# From the project root:
npm start
```
The server will boot on port `4000` and automatically serve both the **Express REST API**, **WebSocket Sync Engine**, and the **React Vite Frontend**:
- **Application URL:** [http://localhost:4000](http://localhost:4000)
- **WebSocket Collab Endpoint:** `ws://localhost:4000/collab/:documentId`

### 4. Run Automated Integration Test Suite
```powershell
npm test
```
Executes the comprehensive 17-test suite verifying API health, JWT auth, RBAC permissions, snapshot compactions, restore flows, comment replies, and Node core stream exports.

Run the Mongoose schema tests (no running MongoDB server required) and the configured ESLint checks with:
```powershell
npm run test:models
npm run test:client
npm run lint
```

Try the Node REPL or run the CommonJS/ES module comparison demo with:
```powershell
npm run repl
npm run modules:demo
```

### 5. Optional MongoDB backend
Copy `.env.example` to `.env`, set `MONGODB_URI` to a MongoDB database you control, and start the server. When configured, Mongoose stores application records in MongoDB; binary Yjs snapshots and updates remain in `server/data/binary`. Switching backends does not migrate existing JSON records. Without `MONGODB_URI`, the existing JSON-file database is used.

### 6. Development Mode (with Vite HMR)
```powershell
# In terminal 1 (Backend):
npm run server

# In terminal 2 (Frontend with Hot Module Replacement):
npm run client
```

---

## 🧪 Quick Test Accounts

| User | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Kiran (Owner)** | `kiran@collab.test` | `Password123!` | Owner (Full Control) |
| **Prabhleen (Editor)** | `prabhleen@collab.test` | `Password123!` | Editor (Read & Write) |
| **Hoor (Editor)** | `hoor@collab.test` | `Password123!` | Editor (Read & Write) |
| **Himanshi (Editor)** | `himanshi@collab.test` | `Password123!` | Editor (Read & Write) |

---

## 📚 Technical Documentation & Interview Answers

- 📖 [Detailed Syllabus Topic Mapping](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/docs/SYLLABUS_MAPPING.md)
- 🎯 [Placement Interview Question & Answer Guide](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/docs/INTERVIEW_GUIDE.md)
- 📮 [Postman / Insomnia API Collection](file:///c:/Users/DELL/OneDrive/Desktop/BACKEND%205sem/docs/POSTMAN_COLLECTION.json)
