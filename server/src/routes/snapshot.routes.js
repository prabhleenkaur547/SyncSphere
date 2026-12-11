import { Router } from 'express';
import { listSnapshots, createSnapshot } from '../controllers/snapshot.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeDocumentRole } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

// Snapshots routes nested under /api/documents/:id/snapshots
router.get('/', authorizeDocumentRole(ROLES.VIEWER), listSnapshots);
router.post('/', authorizeDocumentRole(ROLES.EDITOR), createSnapshot);

export default router;
