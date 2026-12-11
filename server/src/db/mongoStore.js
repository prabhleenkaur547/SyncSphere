import { DocUpdate, Comment, Document, Snapshot, User, Workspace, connectMongo } from '../models/mongoose.js';
import { logger } from '../utils/logger.js';

const models = {
  users: User,
  workspaces: Workspace,
  documents: Document,
  comments: Comment,
  snapshots: Snapshot,
  docUpdates: DocUpdate,
};

function getModel(table) {
  const Model = models[table];
  if (!Model) throw new Error(`Unknown storage table: ${table}`);
  return Model;
}

function normalize(document) {
  if (!document) return null;
  const record = typeof document.toObject === 'function' ? document.toObject() : document;
  const id = String(record._id);
  return {
    ...record,
    id,
    _id: id,
    createdAt: record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt,
    updatedAt: record.updatedAt instanceof Date ? record.updatedAt.toISOString() : record.updatedAt,
  };
}

export class MongoStorageEngine {
  constructor(binaryStore) {
    this.binaryStore = binaryStore;
  }

  async connect() {
    await connectMongo();
    logger.info('MongoDB storage connected');
  }

  async find(table, predicate = () => true) {
    const records = await getModel(table).find().lean();
    return records.map(normalize).filter(predicate);
  }

  async findOne(table, predicate) {
    return (await this.find(table, predicate))[0] || null;
  }

  async findById(table, id) {
    return normalize(await getModel(table).findById(id).lean());
  }

  async insert(table, doc) {
    const id = doc.id || doc._id || `id_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    return normalize(await getModel(table).create({ ...doc, _id: id }));
  }

  async updateById(table, id, updates) {
    const updated = await getModel(table).findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    return normalize(updated);
  }

  async deleteById(table, id) {
    const result = await getModel(table).deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  saveBinary(filename, buffer) {
    return this.binaryStore.saveBinary(filename, buffer);
  }

  readBinary(filename) {
    return this.binaryStore.readBinary(filename);
  }

  getBinaryStream(filename) {
    return this.binaryStore.getBinaryStream(filename);
  }
}
