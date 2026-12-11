import { Router } from 'express';
import {
  listDocuments,
  createDocument,
  getDocumentById,
  updateDocument,
  deleteDocument,
  updatePermissions,
  exportDocument,
} from '../controllers/document.controller.js';
import { restoreSnapshot } from '../controllers/snapshot.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeDocumentRole } from '../middleware/rbac.js';
import { validateCreateDoc } from '../middleware/validator.js';
import { ROLES } from '../config/constants.js';

const router = Router();

// All routes require user authentication
router.use(authenticate);

router.get('/', listDocuments);
router.post('/', validateCreateDoc, createDocument);

router.get('/:id', authorizeDocumentRole(ROLES.VIEWER), getDocumentById);
router.patch('/:id', authorizeDocumentRole(ROLES.EDITOR), updateDocument);
router.delete('/:id', authorizeDocumentRole(ROLES.OWNER), deleteDocument);
router.patch('/:id/permissions', authorizeDocumentRole(ROLES.OWNER), updatePermissions);
router.post('/:id/restore', authorizeDocumentRole(ROLES.EDITOR), restoreSnapshot);
router.get('/:id/export', authorizeDocumentRole(ROLES.VIEWER), exportDocument);

export default router;
