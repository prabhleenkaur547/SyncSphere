import { Router } from 'express';
import { store } from '../db/store.js';
import { authenticate } from '../middleware/auth.js';
import { createWorkspaceData } from '../models/index.js';

const router = Router();
router.use(authenticate);

// Get user workspaces
router.get('/', async (req, res, next) => {
  try {
    const workspaces = await store.find('workspaces', (w) => w.memberIds.includes(req.user.id));
    res.status(200).json({ success: true, count: workspaces.length, workspaces });
  } catch (err) {
    next(err);
  }
});

// Create workspace
router.post('/', async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Workspace name is required' });
    }
    const ws = await store.insert('workspaces', createWorkspaceData({ name, ownerId: req.user.id }));
    res.status(201).json({ success: true, workspace: ws });
  } catch (err) {
    next(err);
  }
});

// Add folder to workspace
router.post('/:id/folders', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { folderName } = req.body;
    const ws = await store.findById('workspaces', id);
    if (!ws) return res.status(404).json({ success: false, error: 'WorkspaceNotFound' });

    if (!folderName || !folderName.trim()) {
      return res.status(400).json({ success: false, error: 'Folder name is required' });
    }

    const folders = ws.folders || [];
    if (!folders.includes(folderName.trim())) {
      folders.push(folderName.trim());
      await store.updateById('workspaces', id, { folders });
    }

    res.status(200).json({ success: true, folders });
  } catch (err) {
    next(err);
  }
});

export default router;
