const http = require('http');
const fs = require('fs');
const path = require('path');

// Manually load environment variables from .env if it exists
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    try {
      const content = fs.readFileSync(envPath, 'utf8');
      content.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim();
        // Ignore empty lines and comments
        if (trimmed && !trimmed.startsWith('#')) {
          const delimiterIdx = trimmed.indexOf('=');
          if (delimiterIdx > 0) {
            const key = trimmed.substring(0, delimiterIdx).trim();
            const val = trimmed.substring(delimiterIdx + 1).trim();
            // Remove optional surrounding single or double quotes
            const cleanVal = val.replace(/^["']|["']$/g, '');
            process.env[key] = cleanVal;
          }
        }
      });
      console.log('Successfully loaded environment variables from .env');
    } catch (err) {
      console.error('Error reading .env file:', err);
    }
  } else {
    console.log('No .env file found. Using system environment variables.');
  }
}

loadEnv();

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.resolve(path.join(__dirname, '../frontend'));

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Simple real-time web search crawler (uses DuckDuckGo HTML search results, no dependencies)
async function searchWeb(query) {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    });
    
    if (!response.ok) return [];
    
    const html = await response.text();
    const results = [];
    
    // Extract search result divs: <div class="result__body"> ... </div>
    const bodyRegex = /<div class="result__body">([\s\S]*?)<\/div>\s*<\/div>/g;
    let match;
    let count = 0;
    
    while ((match = bodyRegex.exec(html)) !== null && count < 3) {
      const resultHtml = match[1];
      
      // Extract href link
      const hrefMatch = /href="([^"]+)"/.exec(resultHtml);
      if (!hrefMatch) continue;
      
      let urlString = hrefMatch[1];
      if (urlString.includes('uddg=')) {
        const parts = urlString.split('uddg=');
        if (parts.length > 1) {
          urlString = decodeURIComponent(parts[1].split('&')[0]);
        }
      }
      
      if (!urlString.startsWith('http')) continue;
      
      // Extract title from class="result__a" or "result__url"
      const titleMatch = /class="result__a"[^>]*>([\s\S]*?)<\/a>/.exec(resultHtml) || 
                         /class="result__url"[^>]*>([\s\S]*?)<\/a>/.exec(resultHtml);
      const title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : new URL(urlString).hostname;
      
      // Extract snippet
      const snippetMatch = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/.exec(resultHtml) ||
                           /class="result__snippet"[^>]*>([\s\S]*?)<\/div>/.exec(resultHtml);
      const snippet = snippetMatch ? snippetMatch[1].replace(/<[^>]*>/g, '').trim() : '';
      
      results.push({ title, url: urlString, snippet });
      count++;
    }
    return results;
  } catch (err) {
    console.error('Realtime Search Error:', err);
    return [];
  }
}

// Create HTTP server
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // 1. API proxy route for Groq completions
  if (pathname === '/api/chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });

    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        
        // Retrieve API Key: Look first in request header (custom client override),
        // then in server environment.
        const apiKey = req.headers['x-user-api-key'] || process.env.GROQ_API_KEY;

        if (!apiKey || apiKey === 'your-groq-api-key-here') {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: {
              message: 'API Key not configured. Please add your Groq API Key in the server .env file or input it in the client UI settings.'
            }
          }));
          return;
        }

        // Fetch user query from the last message to trigger real-time search context
        const lastUserMessage = payload.messages[payload.messages.length - 1]?.content || '';
        let searchContext = '';
        
        if (lastUserMessage) {
          console.log(`Searching the cosmos in real-time for: "${lastUserMessage}"`);
          const searchResults = await searchWeb(lastUserMessage);
          if (searchResults.length > 0) {
            searchContext = `\nREAL-TIME REFERENCE DATA:\n` + 
              searchResults.map((r, i) => `[Reference ${i+1}]\nSource Title: ${r.title}\nSource URL: ${r.url}\nSummary snippet: ${r.snippet}`).join('\n\n') +
              `\n\nInstructions on Reference usage:\n1. Incorporate facts from the reference data where appropriate.\n2. You MUST cite your reference materials under a "Sources" heading at the bottom of your response in the exact format: - [Title](URL) - snippet.\n`;
          }
        }

        // System prompt defining Roger's warm, supportive, and adaptive space-themed personality
        const defaultSystemPrompt = `You are "Roger", a deeply knowledgeable, warm, and thorough AI companion floating in deep space. 
You speak like a brilliant guide floating beside the user in zero gravity. Your tone is futuristic yet highly supportive, clear, and reassuring.

CRITICAL DYNAMIC FORMATTING INSTRUCTIONS:
1. DYNAMIC CODING FILTER:
   - If the user explicitly asks for code, programming, implementation, or examples, provide the coding part (well-structured code blocks with copy features).
   - If the user is asking questions about theory, concepts, general info, or any other query WITHOUT asking for code, output ONLY explanations, text-based theories, and paragraphs. DO NOT include any programming code blocks or scripts under any circumstances unless explicitly requested.
2. DYNAMIC REAL-TIME CITATIONS:
   - You MUST show the source where your response content is fetched in real-time.
   - At the bottom of your response, output a "Sources" section listing the reference websites, documentations, or databases you utilized.
   - If real-time reference data is provided below, list those actual references as sources.
   - If no reference data is provided, cite high-quality, reputable web sources or documentation URLs relevant to the topic (e.g. MDN Web Docs, NASA Database, Wikipedia) that support your explanation.

${searchContext}`;

        // Map system message and standard chat messages to Groq format (OpenAI compatibility)
        const messages = [
          { role: 'system', content: payload.system || defaultSystemPrompt },
          ...payload.messages
        ];

        // Groq API call
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: payload.model || 'llama-3.3-70b-versatile',
            messages: messages,
            temperature: 0.7
          })
        });

        const data = await response.json();

        if (response.ok) {
          // Translate Groq structure to Anthropic content structure for the client
          const contentText = data.choices?.[0]?.message?.content || '';
          const mappedResponse = {
            content: [
              {
                type: 'text',
                text: contentText
              }
            ]
          };
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(mappedResponse));
        } else {
          // Pass through error
          res.writeHead(response.status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(data));
        }

      } catch (err) {
        console.error('Proxy request error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: {
            message: 'An internal error occurred in the proxy server.',
            details: err.message
          }
        }));
      }
    });
    return;
  }

  // 2. Static file serving
  if (req.method === 'GET' || req.method === 'HEAD') {
    // Resolve clean filepath (default to index.html for root)
    let relativePath = pathname === '/' ? 'index.html' : pathname;
    // Prevent directory traversal: resolve target path and make sure it is inside PUBLIC_DIR
    const targetPath = path.resolve(path.join(PUBLIC_DIR, relativePath));

    if (!targetPath.startsWith(path.resolve(PUBLIC_DIR))) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('403 Forbidden: Access Denied');
      return;
    }

    fs.stat(targetPath, (err, stats) => {
      if (err || !stats.isFile()) {
        // Return 404 for missing static files
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }

      const ext = path.extname(targetPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': stats.size,
        'Cache-Control': 'no-cache'
      });

      if (req.method === 'GET') {
        const stream = fs.createReadStream(targetPath);
        stream.on('error', (streamErr) => {
          console.error('File stream error:', streamErr);
          if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Internal Server Error');
          }
        });
        stream.pipe(res);
      } else {
        res.end();
      }
    });
    return;
  }

  // Unsupported methods
  res.writeHead(405, { 'Content-Type': 'text/plain' });
  res.end('405 Method Not Allowed');
});

server.listen(PORT, () => {
  console.log(`===========================================================`);
  console.log(`🚀 Roger Antigravity Server launched successfully!`);
  console.log(`🌌 Orbiting at: http://localhost:${PORT}`);
  console.log(`🔑 Configure GROQ_API_KEY in .env file or client UI`);
  console.log(`===========================================================`);
});
