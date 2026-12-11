import mongoose from 'mongoose';
import { ROLES, DOC_TYPES } from '../config/constants.js';

const { Schema } = mongoose;
const timestamps = { timestamps: true, versionKey: false };

const userSchema = new Schema({
  _id: { type: String },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['owner', 'member'], default: 'member' },
  avatarColor: { type: String, default: '#4f46e5' },
}, { ...timestamps, toJSON: { virtuals: true } });

userSchema.pre('validate', function normalizeEmail() {
  if (this.email) this.email = this.email.trim().toLowerCase();
});
userSchema.virtual('displayName').get(function displayName() {
  return `${this.name} (${this.role})`;
});
userSchema.methods.publicProfile = function publicProfile() {
  return { id: this.id, name: this.name, email: this.email, role: this.role, avatarColor: this.avatarColor };
};
userSchema.statics.findByEmail = function findByEmail(email) {
  return this.findOne({ email: email.trim().toLowerCase() });
};

const workspaceSchema = new Schema({
  _id: { type: String },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  ownerId: { type: String, ref: 'User', required: true, index: true },
  memberIds: [{ type: String, ref: 'User' }],
  folders: { type: [String], default: [] },
}, { ...timestamps, toJSON: { virtuals: true } });
workspaceSchema.virtual('owner', {
  ref: 'User',
  localField: 'ownerId',
  foreignField: '_id',
  justOne: true,
});

const permissionSchema = new Schema({
  userId: { type: String, ref: 'User', required: true },
  userName: { type: String, trim: true },
  userEmail: { type: String, lowercase: true, trim: true },
  role: { type: String, enum: Object.values(ROLES), required: true },
}, { _id: false });

const documentSchema = new Schema({
  _id: { type: String },
  workspaceId: { type: String, ref: 'Workspace', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  type: { type: String, enum: Object.values(DOC_TYPES), default: DOC_TYPES.DOC },
  ownerId: { type: String, ref: 'User', required: true, index: true },
  permissions: { type: [permissionSchema], default: [] },
  isPublic: { type: Boolean, default: false },
  publicRole: { type: String, enum: Object.values(ROLES), default: ROLES.VIEWER },
  starred: { type: Boolean, default: false },
  tags: { type: [String], default: [] },
  version: { type: Number, min: 1, default: 1 },
}, { ...timestamps, toJSON: { virtuals: true } });
documentSchema.index({ workspaceId: 1, updatedAt: -1 });
documentSchema.virtual('owner', {
  ref: 'User',
  localField: 'ownerId',
  foreignField: '_id',
  justOne: true,
});
documentSchema.methods.roleFor = function roleFor(userId) {
  if (this.ownerId === userId) return ROLES.OWNER;
  return this.permissions.find((permission) => permission.userId === userId)?.role
    || (this.isPublic ? this.publicRole : ROLES.VIEWER);
};
documentSchema.statics.visibleTo = function visibleTo(userId) {
  return this.find({
    $or: [{ ownerId: userId }, { 'permissions.userId': userId }, { isPublic: true }],
  });
};
documentSchema.statics.workspaceSummary = function workspaceSummary(workspaceId) {
  return this.aggregate([
    { $match: { workspaceId } },
    {
      $group: {
        _id: '$type',
        documentCount: { $sum: 1 },
        latestUpdate: { $max: '$updatedAt' },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

const replySchema = new Schema({
  id: { type: String, required: true },
  userId: { type: String, ref: 'User', required: true },
  userName: { type: String, required: true, trim: true },
  userAvatar: { type: String, default: '' },
  body: { type: String, required: true, trim: true, maxlength: 5000 },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const commentSchema = new Schema({
  _id: { type: String },
  documentId: { type: String, ref: 'Document', required: true, index: true },
  anchor: { type: Schema.Types.Mixed, default: null },
  threadId: { type: String, required: true, index: true },
  userId: { type: String, ref: 'User', required: true },
  userName: { type: String, required: true, trim: true },
  userAvatar: { type: String, default: '' },
  body: { type: String, required: true, trim: true, maxlength: 5000 },
  resolved: { type: Boolean, default: false },
  resolvedBy: { type: String },
  resolvedAt: { type: Date },
  replies: { type: [replySchema], default: [] },
}, timestamps);

const snapshotSchema = new Schema({
  _id: { type: String },
  documentId: { type: String, ref: 'Document', required: true, index: true },
  version: { type: Number, min: 1, required: true },
  label: { type: String, required: true, trim: true, maxlength: 200 },
  binaryFile: { type: String, required: true },
  byteLength: { type: Number, min: 0, default: 0 },
  createdBy: { type: String, ref: 'User', default: 'system' },
}, timestamps);
snapshotSchema.index({ documentId: 1, version: -1 }, { unique: true });

const updateSchema = new Schema({
  _id: { type: String },
  documentId: { type: String, ref: 'Document', required: true, index: true },
  binaryFile: { type: String, required: true },
  byteLength: { type: Number, min: 0, required: true },
}, timestamps);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Workspace = mongoose.models.Workspace || mongoose.model('Workspace', workspaceSchema);
export const Document = mongoose.models.Document || mongoose.model('Document', documentSchema);
export const Comment = mongoose.models.Comment || mongoose.model('Comment', commentSchema);
export const Snapshot = mongoose.models.Snapshot || mongoose.model('Snapshot', snapshotSchema);
export const DocUpdate = mongoose.models.DocUpdate || mongoose.model('DocUpdate', updateSchema);

export async function connectMongo(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error('MONGODB_URI is required to connect to MongoDB');
  await mongoose.connect(uri);
  return mongoose.connection;
}
