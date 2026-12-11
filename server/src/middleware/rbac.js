import { ROLES, ROLE_HIERARCHY } from '../config/constants.js';
import { store } from '../db/store.js';

export function authorizeDocumentRole(requiredRole) {
  return async (req, res, next) => {
    try {
      const documentId = req.params.id || req.params.documentId;
      if (!documentId) {
        return res.status(400).json({ success: false, error: 'Document ID is required' });
      }

      const doc = await store.findById('documents', documentId);
      if (!doc) {
        return res.status(404).json({ success: false, error: 'DocumentNotFound', message: 'Document does not exist' });
      }

      req.document = doc;

      // Unauthenticated visitor check on public document
      if (!req.user) {
        if (doc.isPublic && ROLE_HIERARCHY[doc.publicRole] >= ROLE_HIERARCHY[requiredRole]) {
          req.userRole = doc.publicRole;
          return next();
        }
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Authentication required to access this document',
        });
      }

      // Check if user is owner
      if (doc.ownerId === req.user.id) {
        req.userRole = ROLES.OWNER;
        return next();
      }

      // Check explicit permissions
      const userPerm = doc.permissions?.find((p) => p.userId === req.user.id);
      let effectiveRole = userPerm ? userPerm.role : null;

      // Fallback to public document role if higher
      if (doc.isPublic && (!effectiveRole || ROLE_HIERARCHY[doc.publicRole] > ROLE_HIERARCHY[effectiveRole])) {
        effectiveRole = doc.publicRole;
      }

      if (!effectiveRole || (ROLE_HIERARCHY[effectiveRole] || 0) < ROLE_HIERARCHY[requiredRole]) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: `Insufficient permissions. Required role: '${requiredRole}', your role: '${effectiveRole || 'none'}'`,
        });
      }

      req.userRole = effectiveRole;
      next();
    } catch (err) {
      next(err);
    }
  };
}
