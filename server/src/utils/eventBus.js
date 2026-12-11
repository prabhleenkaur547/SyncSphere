import { EventEmitter } from 'events';
import { logger } from './logger.js';

class WorkspaceEventBus extends EventEmitter {
  constructor() {
    super();
    // Allow higher listener count for many active document rooms
    this.setMaxListeners(100);
    
    // Core module EventEmitter error listener
    this.on('error', (err) => {
      logger.error('Unhandled EventEmitter error in WorkspaceEventBus', { error: err.message, stack: err.stack });
    });
  }

  emitSafe(event, ...args) {
    try {
      logger.debug(`[EventBus] Emitting event: ${event}`, { argCount: args.length });
      return this.emit(event, ...args);
    } catch (err) {
      logger.error(`[EventBus] Error while emitting event ${event}:`, { error: err.message });
      return false;
    }
  }
}

export const eventBus = new WorkspaceEventBus();
