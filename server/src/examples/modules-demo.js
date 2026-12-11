import path from 'node:path';
import legacyPath from './legacy-path.cjs';

const filePath = process.argv[2] || 'src/server.js';

console.log(`ES modules (import): ${path.basename(filePath)}`);
console.log(`CommonJS (require): ${legacyPath.basename(filePath)}`);
