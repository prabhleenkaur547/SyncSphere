import { store } from '../db/store.js';
import { createCommentData } from '../models/index.js';
import { eventBus } from '../utils/eventBus.js';
import { SYNC_EVENTS, ROLES } from '../config/constants.js';

export async function listComments(req, res, next) {
  try {
    const documentId = req.params.id || req.params.documentId;
    const comments = await store.find('comments', (c) => c.documentId === documentId);

    // Sort by creation time
    comments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (err) {
    next(err);
  }
}

export async function createComment(req, res, next) {
  try {
    const documentId = req.params.id || req.params.documentId;
    const { body, anchor, threadId } = req.body;
    const user = req.user;

    const commentData = createCommentData({
      documentId,
      anchor,
      threadId,
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatarColor,
      body,
    });

    const comment = await store.insert('comments', commentData);

    eventBus.emitSafe(SYNC_EVENTS.COMMENT_ADDED, { documentId, commentId: comment.id });

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment,
    });
  } catch (err) {
    next(err);
  }
}

export async function addReply(req, res, next) {
  try {
    const { commentId } = req.params;
    const { body } = req.body;
    const user = req.user;

    if (!body || !body.trim()) {
      return res.status(400).json({ success: false, error: 'Reply text cannot be empty' });
    }

    const comment = await store.findById('comments', commentId);
    if (!comment) {
      return res.status(404).json({ success: false, error: 'CommentNotFound' });
    }

    const reply = {
      id: `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatarColor,
      body: body.trim(),
      createdAt: new Date().toISOString(),
    };

    const replies = comment.replies ? [...comment.replies, reply] : [reply];
    const updated = await store.updateById('comments', commentId, { replies });

    res.status(200).json({
      success: true,
      message: 'Reply added successfully',
      comment: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleResolve(req, res, next) {
  try {
    const { commentId } = req.params;
    const comment = await store.findById('comments', commentId);
    if (!comment) {
      return res.status(404).json({ success: false, error: 'CommentNotFound' });
    }

    const resolved = !comment.resolved;
    const updated = await store.updateById('comments', commentId, {
      resolved,
      resolvedBy: resolved ? req.user.name : null,
      resolvedAt: resolved ? new Date().toISOString() : null,
    });

    res.status(200).json({
      success: true,
      message: resolved ? 'Comment thread marked as resolved' : 'Comment thread re-opened',
      comment: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteComment(req, res, next) {
  try {
    const { commentId } = req.params;
    const comment = await store.findById('comments', commentId);
    if (!comment) {
      return res.status(404).json({ success: false, error: 'CommentNotFound' });
    }

    // Only author or doc owner can delete
    if (comment.userId !== req.user.id && req.userRole !== ROLES.OWNER) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Only the comment author or document owner can delete this comment',
      });
    }

    await store.deleteById('comments', commentId);

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}
