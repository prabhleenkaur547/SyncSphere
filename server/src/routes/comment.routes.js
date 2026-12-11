import { Router } from 'express';
import {
  listComments,
  createComment,
  addReply,
  toggleResolve,
  deleteComment,
} from '../controllers/comment.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorizeDocumentRole } from '../middleware/rbac.js';
import { validateComment } from '../middleware/validator.js';
import { ROLES } from '../config/constants.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

// Commenter, Editor, and Owner can comment; Viewer can list comments
router.get('/', authorizeDocumentRole(ROLES.VIEWER), listComments);
router.post('/', authorizeDocumentRole(ROLES.COMMENTER), validateComment, createComment);
router.post('/:commentId/reply', authorizeDocumentRole(ROLES.COMMENTER), addReply);
router.patch('/:commentId/resolve', authorizeDocumentRole(ROLES.COMMENTER), toggleResolve);
router.delete('/:commentId', authorizeDocumentRole(ROLES.COMMENTER), deleteComment);

export default router;
