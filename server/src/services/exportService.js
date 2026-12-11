import { Readable, Transform, pipeline } from 'stream';
import { promisify } from 'util';
import { snapshotService } from './snapshotService.js';
import { logger } from '../utils/logger.js';

const streamPipeline = promisify(pipeline);

export class ExportService {
  /**
   * Generates a streaming export of a document (doc or board)
   */
  async streamDocumentExport(document, format, res) {
    const { ydoc } = await snapshotService.loadDocumentState(document.id);

    let contentType = 'text/plain; charset=utf-8';
    let fileExtension = 'txt';
    let contentStream;

    if (document.type === 'doc') {
      // TipTap doc stores content in Y.XmlFragment('default') or Y.Text
      const ytext = ydoc.getText('codemirror') || ydoc.getText('content');
      const fragment = ydoc.getXmlFragment('default');
      let textContent = '';

      if (fragment && fragment.length > 0) {
        textContent = fragment.toString();
      } else if (ytext && ytext.length > 0) {
        textContent = ytext.toString();
      } else {
        textContent = `# ${document.title}\n\n*Created with Real-Time Collaborative Workspace*\n\nDocument is currently empty.`;
      }

      if (format === 'markdown' || format === 'md') {
        contentType = 'text/markdown; charset=utf-8';
        fileExtension = 'md';
        const mdHeader = `# ${document.title}\n*Exported on ${new Date().toLocaleString()}*\n\n---\n\n`;
        contentStream = Readable.from([mdHeader, textContent]);
      } else if (format === 'html') {
        contentType = 'text/html; charset=utf-8';
        fileExtension = 'html';
        const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${document.title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; color: #1f2937; }
    h1 { border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
    pre { background: #f3f4f6; padding: 15px; border-radius: 8px; overflow-x: auto; }
  </style>
</head>
<body>
  <h1>${document.title}</h1>
  <p><em>Exported from Collaborative Docs on ${new Date().toLocaleString()}</em></p>
  <hr/>
  <div>${textContent.replace(/\n/g, '<br/>')}</div>
</body>
</html>`;
        contentStream = Readable.from([htmlDoc]);
      } else {
        // JSON format
        contentType = 'application/json; charset=utf-8';
        fileExtension = 'json';
        const jsonExport = JSON.stringify({
          documentId: document.id,
          title: document.title,
          type: document.type,
          exportedAt: new Date().toISOString(),
          version: document.version,
          content: textContent,
        }, null, 2);
        contentStream = Readable.from([jsonExport]);
      }
    } else {
      // Whiteboard data stored in Y.Array('elements') or Y.Map
      const elements = ydoc.getArray('elements').toArray();
      const assets = ydoc.getMap('assets').toJSON();

      contentType = 'application/json; charset=utf-8';
      fileExtension = 'json';

      const boardData = {
        documentId: document.id,
        title: document.title,
        type: 'board',
        exportedAt: new Date().toISOString(),
        version: document.version,
        whiteboard: {
          elementCount: elements.length,
          elements,
          assets,
        },
      };

      contentStream = Readable.from([JSON.stringify(boardData, null, 2)]);
    }

    // Set streaming HTTP headers
    const safeFilename = document.title.replace(/[^a-z0-9_-]/gi, '_').toLowerCase();
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.${fileExtension}"`);

    // Transform stream: demonstrates Node.js core stream chunking and logging
    const chunkTransform = new Transform({
      transform(chunk, encoding, callback) {
        logger.debug(`[ExportStream] Streaming chunk: ${chunk.length} bytes`);
        this.push(chunk);
        callback();
      },
    });

    try {
      await streamPipeline(contentStream, chunkTransform, res);
      logger.info(`[ExportService] Successfully streamed ${format} export for document ${document.id}`);
    } catch (err) {
      logger.error(`[ExportService] Stream failed during export`, { error: err.message });
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: 'ExportStreamFailed', message: err.message });
      }
    }
  }
}

export const exportService = new ExportService();
