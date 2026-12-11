import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { store } from '../db/store.js';
import { createUserData, createWorkspaceData } from '../models/index.js';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/constants.js';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existingUser = await store.findOne('users', (u) => u.email === email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'EmailAlreadyInUse',
        message: 'An account with this email address already exists',
      });
    }

    // Password hashing with bcrypt (Unit 4)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await store.insert('users', createUserData({ name, email, passwordHash }));

    // Create a default workspace for the new user
    const workspace = await store.insert('workspaces', createWorkspaceData({ name: `${name}'s Workspace`, ownerId: user.id }));

    // Generate JWT token
    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatarColor,
        workspaceId: workspace.id,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await store.findOne('users', (u) => u.email === email);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'InvalidCredentials',
        message: 'Invalid email or password combination',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'InvalidCredentials',
        message: 'Invalid email or password combination',
      });
    }

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    const workspace = await store.findOne('workspaces', (w) => w.ownerId === user.id);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatarColor,
        workspaceId: workspace?.id,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await store.findById('users', req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'UserNotFound' });
    }

    const workspaces = await store.find('workspaces', (w) => w.memberIds.includes(user.id));

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatarColor,
        workspaces,
      },
    });
  } catch (err) {
    next(err);
  }
}
