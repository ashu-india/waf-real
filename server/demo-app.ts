import express from 'express';
import { Request, Response } from 'express';

export function createDemoApp() {
  const app = express();
  
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Serve static files
  app.use(express.static('public'));

  // Demo app routes
  app.get('/', (req: Request, res: Response) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Demo Application - Protected by WAF</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
          .container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          h1 { color: #1976D2; margin-bottom: 20px; }
          .alert { padding: 10px; margin: 15px 0; border-radius: 4px; }
          .alert-info { background: #e3f2fd; border: 1px solid #1976D2; color: #1976D2; }
          .alert-warning { background: #fff3e0; border: 1px solid #f57c00; color: #f57c00; }
          .form-group { margin: 15px 0; }
          label { display: block; margin-bottom: 5px; font-weight: 500; }
          input, textarea { width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; }
          button { background: #1976D2; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; }
          button:hover { background: #1565C0; }
          .test-section { margin: 30px 0; padding: 20px; background: #f8f9fa; border-radius: 4px; }
          .test-buttons { display: flex; gap: 10px; flex-wrap: wrap; margin: 15px 0; }
          .test-button { background: #dc3545; font-size: 12px; padding: 8px 12px; }
          .test-button:hover { background: #c82333; }
          pre { background: #f1f1f1; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🛡️ Demo Application</h1>
          <div class="alert alert-info">
            <strong>Protected by SecureGuard WAF</strong><br>
            This application is protected by our Web Application Firewall. All traffic is monitored and analyzed for security threats.
          </div>

          <h2>User Login Form</h2>
          <form action="/login" method="POST">
            <div class="form-group">
              <label for="username">Username:</label>
              <input type="text" id="username" name="username" placeholder="Enter your username">
            </div>
            <div class="form-group">
              <label for="password">Password:</label>
              <input type="password" id="password" name="password" placeholder="Enter your password">
            </div>
            <button type="submit">Login</button>
          </form>

          <h2>Search Products</h2>
          <form action="/search" method="GET">
            <div class="form-group">
              <label for="query">Search Query:</label>
              <input type="text" id="query" name="q" placeholder="Search for products...">
            </div>
            <button type="submit">Search</button>
          </form>

          <h2>Contact Form</h2>
          <form action="/contact" method="POST">
            <div class="form-group">
              <label for="name">Name:</label>
              <input type="text" id="name" name="name" placeholder="Your name">
            </div>
            <div class="form-group">
              <label for="email">Email:</label>
              <input type="email" id="email" name="email" placeholder="your.email@example.com">
            </div>
            <div class="form-group">
              <label for="message">Message:</label>
              <textarea id="message" name="message" rows="4" placeholder="Your message..."></textarea>
            </div>
            <button type="submit">Send Message</button>
          </form>

          <div class="test-section">
            <h3>⚠️ Security Test Vectors</h3>
            <div class="alert alert-warning">
              <strong>WARNING:</strong> The buttons below will trigger security attacks that should be blocked by the WAF. 
              These are for testing purposes only.
            </div>
            
            <h4>SQL Injection Tests</h4>
            <div class="test-buttons">
              <button class="test-button" onclick="testSQLInjection1()">Union Select Attack</button>
              <button class="test-button" onclick="testSQLInjection2()">Boolean-based Attack</button>
              <button class="test-button" onclick="testSQLInjection3()">Comment-based Attack</button>
            </div>

            <h4>XSS Tests</h4>
            <div class="test-buttons">
              <button class="test-button" onclick="testXSS1()">Script Tag Injection</button>
              <button class="test-button" onclick="testXSS2()">Event Handler Injection</button>
              <button class="test-button" onclick="testXSS3()">JavaScript URL</button>
            </div>

            <h4>Path Traversal Tests</h4>
            <div class="test-buttons">
              <button class="test-button" onclick="testPathTraversal1()">Directory Traversal</button>
              <button class="test-button" onclick="testPathTraversal2()">Encoded Traversal</button>
            </div>

            <div id="testResult" style="margin-top: 15px;"></div>
          </div>

          <h2>API Endpoints</h2>
          <ul>
            <li><code>GET /api/users</code> - Get user list</li>
            <li><code>GET /api/products</code> - Get products</li>
            <li><code>POST /api/data</code> - Submit data</li>
            <li><code>GET /vulnerable/lfi?file=...</code> - Vulnerable to LFI (intentionally)</li>
          </ul>
        </div>

        <script>
          function showResult(message, isBlocked = false) {
            const resultDiv = document.getElementById('testResult');
            resultDiv.innerHTML = '<pre style="color: ' + (isBlocked ? 'red' : 'green') + '">' + message + '</pre>';
          }

          async function testSQLInjection1() {
            try {
              const response = await fetch('/search?q=\\'%20UNION%20SELECT%20password%20FROM%20users--');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ SQL Injection blocked by WAF: ' + text, true);
              } else {
                showResult('❌ SQL Injection not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testSQLInjection2() {
            try {
              const response = await fetch('/search?q=admin\\'%20AND%201=1--');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ Boolean SQL Injection blocked by WAF: ' + text, true);
              } else {
                showResult('❌ Boolean SQL Injection not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testSQLInjection3() {
            try {
              const response = await fetch('/search?q=test\\'/**/OR/**/1=1--');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ Comment-based SQL Injection blocked by WAF: ' + text, true);
              } else {
                showResult('❌ Comment-based SQL Injection not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testXSS1() {
            try {
              const response = await fetch('/search?q=<script>alert(\\'XSS\\')</script>');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ XSS Script Tag blocked by WAF: ' + text, true);
              } else {
                showResult('❌ XSS Script Tag not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testXSS2() {
            try {
              const response = await fetch('/search?q=<img%20src=x%20onerror=alert(\\'XSS\\')>');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ XSS Event Handler blocked by WAF: ' + text, true);
              } else {
                showResult('❌ XSS Event Handler not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testXSS3() {
            try {
              const response = await fetch('/search?q=<a%20href=javascript:alert(\\'XSS\\')>Click</a>');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ JavaScript URL blocked by WAF: ' + text, true);
              } else {
                showResult('❌ JavaScript URL not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testPathTraversal1() {
            try {
              const response = await fetch('/vulnerable/lfi?file=../../../etc/passwd');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ Path Traversal blocked by WAF: ' + text, true);
              } else {
                showResult('❌ Path Traversal not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }

          async function testPathTraversal2() {
            try {
              const response = await fetch('/vulnerable/lfi?file=%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd');
              const text = await response.text();
              if (response.status === 403) {
                showResult('✅ Encoded Path Traversal blocked by WAF: ' + text, true);
              } else {
                showResult('❌ Encoded Path Traversal not blocked: ' + text);
              }
            } catch (error) {
              showResult('Error: ' + error.message);
            }
          }
        </script>
      </body>
      </html>
    `);
  });

  // Login endpoint
  app.post('/login', (req: Request, res: Response) => {
    const { username, password } = req.body;
    
    if (username === 'admin' && password === 'password') {
      res.json({ success: true, message: 'Login successful', user: { username, role: 'admin' } });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });

  // Search endpoint
  app.get('/search', (req: Request, res: Response) => {
    const query = req.query.q as string;
    
    const products = [
      { id: 1, name: 'Laptop Computer', price: 999.99 },
      { id: 2, name: 'Smartphone', price: 599.99 },
      { id: 3, name: 'Tablet Device', price: 299.99 },
      { id: 4, name: 'Wireless Headphones', price: 199.99 },
      { id: 5, name: 'Smart Watch', price: 349.99 }
    ];

    const filteredProducts = products.filter(p => 
      p.name.toLowerCase().includes((query || '').toLowerCase())
    );

    res.json({
      query,
      results: filteredProducts,
      total: filteredProducts.length
    });
  });

  // Contact endpoint
  app.post('/contact', (req: Request, res: Response) => {
    const { name, email, message } = req.body;
    
    res.json({
      success: true,
      message: 'Contact form submitted successfully',
      data: { name, email, messageLength: message?.length || 0 }
    });
  });

  // API endpoints
  app.get('/api/users', (req: Request, res: Response) => {
    res.json([
      { id: 1, username: 'john_doe', email: 'john@example.com', role: 'user' },
      { id: 2, username: 'jane_smith', email: 'jane@example.com', role: 'admin' },
      { id: 3, username: 'bob_wilson', email: 'bob@example.com', role: 'user' }
    ]);
  });

  app.get('/api/products', (req: Request, res: Response) => {
    res.json([
      { id: 1, name: 'Laptop Computer', price: 999.99, category: 'Electronics' },
      { id: 2, name: 'Smartphone', price: 599.99, category: 'Electronics' },
      { id: 3, name: 'Office Chair', price: 199.99, category: 'Furniture' },
      { id: 4, name: 'Desk Lamp', price: 49.99, category: 'Lighting' }
    ]);
  });

  app.post('/api/data', (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'Data received successfully',
      timestamp: new Date().toISOString(),
      data: req.body
    });
  });

  // Intentionally vulnerable endpoint for testing
  app.get('/vulnerable/lfi', (req: Request, res: Response) => {
    const file = req.query.file as string;
    
    if (!file) {
      return res.status(400).json({ error: 'File parameter required' });
    }

    // This would be vulnerable in a real application
    res.json({
      error: 'File access blocked by security policy',
      requestedFile: file,
      message: 'This endpoint is intentionally vulnerable for testing WAF protection'
    });
  });

  // 404 handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      error: 'Not Found',
      path: req.path,
      message: 'The requested resource was not found'
    });
  });

  return app;
}
