import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logDir = path.resolve(process.env.LOG_DIR || path.resolve(__dirname, '../../logs'));

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const logStream = fs.createWriteStream(path.join(logDir, 'app.log'), { flags: 'a' });

function formatMessage(level, message, meta) {
  const timestamp = new Date().toISOString();
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
}

export const logger = {
  info(message, meta) {
    const formatted = formatMessage('info', message, meta);
    console.log('\x1b[36m%s\x1b[0m', formatted);
    logStream.write(formatted + '\n');
  },
  warn(message, meta) {
    const formatted = formatMessage('warn', message, meta);
    console.warn('\x1b[33m%s\x1b[0m', formatted);
    logStream.write(formatted + '\n');
  },
  error(message, meta) {
    const formatted = formatMessage('error', message, meta);
    console.error('\x1b[31m%s\x1b[0m', formatted);
    logStream.write(formatted + '\n');
  },
  debug(message, meta) {
    if (process.env.DEBUG) {
      const formatted = formatMessage('debug', message, meta);
      console.debug('\x1b[90m%s\x1b[0m', formatted);
      logStream.write(formatted + '\n');
    }
  },
  getLogStream() {
    return logStream;
  }
};
