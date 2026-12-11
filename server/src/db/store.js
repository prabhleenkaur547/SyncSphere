import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';
import { MongoStorageEngine } from './mongoStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.resolve(__dirname, '../../data'));
const BINARY_DIR = path.resolve(DATA_DIR, 'binary');

// Ensure data directories exist synchronously on boot
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BINARY_DIR)) {
  fs.mkdirSync(BINARY_DIR, { recursive: true });
}

class StorageEngine {
  constructor() {
    this.tables = {
      users: path.join(DATA_DIR, 'users.json'),
      workspaces: path.join(DATA_DIR, 'workspaces.json'),
      documents: path.join(DATA_DIR, 'documents.json'),
      comments: path.join(DATA_DIR, 'comments.json'),
      snapshots: path.join(DATA_DIR, 'snapshots.json'),
      docUpdates: path.join(DATA_DIR, 'docUpdates.json'),
    };
    this.cache = new Map();
    this.locks = new Map();
    this._initTables();
  }

  _initTables() {
    for (const [table, filePath] of Object.entries(this.tables)) {
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify([]), 'utf-8');
        this.cache.set(table, []);
      } else {
        try {
          const raw = fs.readFileSync(filePath, 'utf-8');
          this.cache.set(table, JSON.parse(raw || '[]'));
        } catch {
          this.cache.set(table, []);
        }
      }
    }
    logger.info('StorageEngine initialized tables in data directory', { tables: Object.keys(this.tables) });
  }

  async _flushTable(table) {
    const data = this.cache.get(table) || [];
    const filePath = this.tables[table];
    const tempPath = `${filePath}.tmp.${Date.now()}`;
    await fsp.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    await fsp.rename(tempPath, filePath);
  }

  async find(table, predicate = () => true) {
    const list = this.cache.get(table) || [];
    return list.filter(predicate);
  }

  async findOne(table, predicate) {
    const list = this.cache.get(table) || [];
    return list.find(predicate) || null;
  }

  async findById(table, id) {
    return this.findOne(table, (item) => item.id === id || item._id === id);
  }

  async insert(table, doc) {
    const list = this.cache.get(table) || [];
    const id = doc.id || doc._id || `id_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const newDoc = {
      ...doc,
      id,
      _id: id,
      createdAt: doc.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    list.push(newDoc);
    this.cache.set(table, list);
    await this._flushTable(table);
    return newDoc;
  }

  async updateById(table, id, updates) {
    const list = this.cache.get(table) || [];
    const index = list.findIndex((item) => item.id === id || item._id === id);
    if (index === -1) return null;

    const existing = list[index];
    const updated = {
      ...existing,
      ...updates,
      id: existing.id,
      _id: existing._id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    list[index] = updated;
    this.cache.set(table, list);
    await this._flushTable(table);
    return updated;
  }

  async deleteById(table, id) {
    const list = this.cache.get(table) || [];
    const index = list.findIndex((item) => item.id === id || item._id === id);
    if (index === -1) return false;

    list.splice(index, 1);
    this.cache.set(table, list);
    await this._flushTable(table);
    return true;
  }

  // Binary storage for Yjs updates & snapshots (Buffers & Uint8Array)
  async saveBinary(filename, buffer) {
    const filePath = path.join(BINARY_DIR, filename);
    await fsp.writeFile(filePath, Buffer.from(buffer));
    return filePath;
  }

  async readBinary(filename) {
    const filePath = path.join(BINARY_DIR, filename);
    if (!fs.existsSync(filePath)) return null;
    return await fsp.readFile(filePath);
  }

  getBinaryStream(filename) {
    const filePath = path.join(BINARY_DIR, filename);
    if (!fs.existsSync(filePath)) return null;
    return fs.createReadStream(filePath);
  }
}

const fileStore = new StorageEngine();
export const store = process.env.MONGODB_URI
  ? new MongoStorageEngine(fileStore)
  : fileStore;
