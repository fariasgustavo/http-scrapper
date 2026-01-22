import * as http from 'http';

const PORT = 3000;

export function createTestServer(): http.Server {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    // Route handling
    if (pathname === '/' || pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Test Page</title>
            <script src="/app.js"></script>
          </head>
          <body>
            <h1>Test Page</h1>
            <script>
              fetch('/api/data').then(r => r.json()).then(d => console.log(d));
            </script>
          </body>
        </html>
      `);
    } else if (pathname === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(`
        console.log('App loaded');
        document.addEventListener('DOMContentLoaded', () => {
          console.log('DOM ready');
        });
      `);
    } else if (pathname === '/api/data') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Hello from API', data: [1, 2, 3] }));
    } else if (pathname === '/redirect') {
      res.writeHead(302, { 'Location': '/' });
      res.end();
    } else if (pathname === '/large.js') {
      // Generate a large JS file (1MB)
      const largeContent = 'console.log("large file");\n'.repeat(50000);
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(largeContent);
    } else if (pathname === '/excluded') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body>This should be excluded</body></html>');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    }
  });

  return server;
}

// If run directly, start the server
if (require.main === module) {
  const server = createTestServer();
  server.listen(PORT, () => {
    console.log(`Test server running on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    server.close(() => {
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    server.close(() => {
      process.exit(0);
    });
  });
}

