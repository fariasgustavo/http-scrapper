#!/usr/bin/env node

import { Command } from 'commander';
import { Recorder } from './recorder';
import { RecorderConfig, FilterConfig, RedactionConfig } from './types';
import { parseDomainList } from './network/filter';
import * as path from 'path';

const program = new Command();

program
  .name('httpscrapper-record')
  .description('Record browser sessions and capture HTTP requests/responses')
  .version('0.1.0');

program
  .command('record')
  .description('Record a browser session')
  .requiredOption('--url <url>', 'Target URL to navigate to')
  .option('--include-domain <domains>', 'Comma-separated list of domains to include')
  .option('--exclude-domain <domains>', 'Comma-separated list of domains to exclude')
  .option('--redact-header <name>', 'Additional header names to redact (repeatable)', (value, prev: string[]) => {
    prev.push(value);
    return prev;
  }, [])
  .option('--no-redact', 'Disable all redaction (unsafe)')
  .option('--output-dir <path>', 'Output directory', './capture')
  .option('--headless', 'Run browser in headless mode', false)
  .option('--no-cache-disable', 'Skip cache disabling')
  .option('--timeout <ms>', 'Maximum recording duration in milliseconds', '300000')
  .option('--wait-for-idle', 'Wait for network idle before stopping', false)
  .action(async (options) => {
    try {
      // Validate URL
      let targetUrl: URL;
      try {
        targetUrl = new URL(options.url);
      } catch (error) {
        console.error('Invalid URL:', options.url);
        process.exit(1);
      }

      // Validate protocol
      if (!['http:', 'https:'].includes(targetUrl.protocol)) {
        console.error('URL must use http:// or https://');
        process.exit(1);
      }

      // Parse domain filters
      const includedDomains = parseDomainList(options.includeDomain);
      const excludedDomains = parseDomainList(options.excludeDomain);

      // Build config
      const filters: FilterConfig = {
        includedDomains,
        excludedDomains,
      };

      const redaction: RedactionConfig = {
        enabled: options.redact !== false, // --no-redact sets redact to false
        headers: Array.isArray(options.redactHeader) ? options.redactHeader : [],
      };

      const config: RecorderConfig = {
        url: options.url,
        outputDir: path.resolve(options.outputDir),
        headless: options.headless,
        disableCache: options.cacheDisable !== false, // --no-cache-disable sets cacheDisable to false
        timeout: parseInt(options.timeout, 10),
        waitForIdle: options.waitForIdle,
        filters,
        redaction,
      };

      // Create recorder and run
      const recorder = new Recorder(config);
      await recorder.record();
    } catch (error) {
      console.error('Error:', error);
      process.exit(1);
    }
  });

program.parse();

