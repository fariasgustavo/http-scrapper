import * as fs from 'fs/promises';
import * as path from 'path';
import { RequestEvent } from '../types';

export class RequestLogger {
  private filePath: string;
  private writeQueue: RequestEvent[] = [];
  private flushInterval: NodeJS.Timeout | null = null;
  private readonly BATCH_SIZE = 10;
  private readonly FLUSH_INTERVAL_MS = 1000;

  constructor(outputDir: string) {
    this.filePath = path.join(outputDir, 'requests.jsonl');
  }

  /**
   * Initialize the logger (create file, start flush interval)
   */
  async initialize(): Promise<void> {
    // Ensure directory exists
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    
    // Create empty file
    await fs.writeFile(this.filePath, '', 'utf-8');
    
    // Start periodic flush
    this.flushInterval = setInterval(() => {
      this.flush().catch(console.error);
    }, this.FLUSH_INTERVAL_MS);
  }

  /**
   * Log a request event
   */
  async log(event: RequestEvent): Promise<void> {
    this.writeQueue.push(event);
    
    // Flush if batch size reached
    if (this.writeQueue.length >= this.BATCH_SIZE) {
      await this.flush();
    }
  }

  /**
   * Flush queued events to disk
   */
  async flush(): Promise<void> {
    if (this.writeQueue.length === 0) {
      return;
    }
    
    const events = this.writeQueue.splice(0);
    const lines = events.map(event => JSON.stringify(event)).join('\n') + '\n';
    
    try {
      await fs.appendFile(this.filePath, lines, 'utf-8');
    } catch (error) {
      console.error('Failed to write to requests.jsonl:', error);
      // Re-queue events for retry
      this.writeQueue.unshift(...events);
    }
  }

  /**
   * Close the logger (flush remaining events, clear interval)
   */
  async close(): Promise<void> {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
    await this.flush();
  }
}

