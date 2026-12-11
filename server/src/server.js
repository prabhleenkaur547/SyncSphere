import 'dotenv/config';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import { DEFAULT_PORT, SNAPSHOT_INTERVAL_MS } from './config/constants.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { setupCollabServer } from './sync/collabServer.js';
import { pubsub } from './services/pubsubService.js';
import { snapshotService } from './services/snapshotService.js';
import { store } from './db/store.js';
import { seedDemoData } from './db/seed.js';

// Route imports
import authRoutes from './routes/auth.routes.js';
import docRoutes from './routes/doc.routes.js';
import snapshotRoutes from './routes/snapshot.routes.js';
import commentRoutes from './routes/comment.routes.js';
import workspaceRoutes from './routes/workspace.routes.js';
import uploadRoutes from './routes/upload.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

const app = express();
const server = http.createServer(app);

// 1. Core Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Unit 2 & 3: HTTP request logging with stream
app.use(morgan('combined', { stream: logger.getLogStream() }));
app.use(morgan('dev'));

// Static file hosting for uploaded files (Multer)
app.use('/uploads', express.static(UPLOADS_DIR));

// 2. Health & Root endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    service: 'Real-Time Collaborative Workspace (Docs + Whiteboard)',
  });
});

// 3. API Routes mounting
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/documents', docRoutes);
app.use('/api/documents/:id/snapshots', snapshotRoutes);
app.use('/api/documents/:id/comments', commentRoutes);
app.use('/api/upload', uploadRoutes);

// 4. Serve Single-Page App in Production (Vite bundle)
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/collab')) {
      return next();
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

// 5. Handle 404 for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'RouteNotFound',
    message: `The endpoint ${req.method} ${req.originalUrl} does not exist on this server`,
  });
});

// 6. Centralized Error Handling Middleware (Unit 4)
app.use(errorHandler);

// 6. Initialize Services & WebSocket Collab Server
async function bootstrap() {
  try {
    if (typeof store.connect === 'function') {
      await store.connect();
    }

    // Initialize Redis or In-Memory PubSub layer
    await pubsub.init();

    // Attach Yjs WebSocket sync server to HTTP server upgrade protocol
    setupCollabServer(server);

    // Seed default demo accounts and collaborative sample documents
    await seedDemoData();

    // Periodic snapshot compaction background runner
    const compactionTimer = setInterval(async () => {
      try {
        const docs = await store.find('documents', () => true);
        for (const doc of docs) {
          const updates = await store.find('docUpdates', (u) => u.documentId === doc.id);
          if (updates.length > 20) {
            logger.info(`[CompactionWorker] Periodic compaction for doc ${doc.id}`);
            await snapshotService.compactSnapshot(doc.id, 'Scheduled compaction snapshot');
          }
        }
      } catch (err) {
        logger.error('[CompactionWorker] Error in background compaction', { error: err.message });
      }
    }, SNAPSHOT_INTERVAL_MS);

    // Start HTTP & WS server
    server.listen(DEFAULT_PORT, () => {
      logger.info(`=======================================================`);
      logger.info(`🚀 Real-Time Collaborative Workspace Server started!`);
      logger.info(`📡 HTTP API available at: http://localhost:${DEFAULT_PORT}`);
      logger.info(`🔌 WebSocket Collab sync at: ws://localhost:${DEFAULT_PORT}/collab/:documentId`);
      logger.info(`=======================================================`);
    });

    // Graceful shutdown handling
    const shutdown = () => {
      logger.info('Shutting down server gracefully...');
      clearInterval(compactionTimer);
      server.close(() => {
        logger.info('HTTP and WebSocket server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    logger.error('Failed to bootstrap server', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

// Global process error handlers (Unit 2)
process.on('uncaughtException', (err) => {
  logger.error('CRITICAL: Uncaught Exception', { error: err.message, stack: err.stack });
});

process.on('unhandledRejection', (reason) => {
  logger.error('CRITICAL: Unhandled Promise Rejection', { reason });
});

bootstrap();
