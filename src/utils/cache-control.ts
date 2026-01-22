import { CDPSession } from 'playwright';

/**
 * Disable browser cache via Chrome DevTools Protocol
 */
export async function disableCache(cdpSession: CDPSession): Promise<void> {
  try {
    await cdpSession.send('Network.setCacheDisabled', { cacheDisabled: true });
  } catch (error) {
    console.warn('Failed to disable cache via CDP:', error);
    // Continue anyway - Playwright context should still be clean
  }
}

