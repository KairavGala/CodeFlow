/**
 * CodeFlow — Local Development API Server
 * 
 * Provides a lightweight local runner for Vercel Serverless Functions
 * without requiring the global Vercel CLI.
 * 
 * Command: npm run dev:api
 */

import http from 'http';
import { dispatchApiRequest } from '../server/api-dispatcher.js';
import { getAiConfig, isApiKeyConfigured } from '../server/config/ai.js';

const PORT = parseInt(process.env.PORT || '3000', 10);

const server = http.createServer(async (req, res) => {
  const handled = await dispatchApiRequest(req, res);
  if (!handled) {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not Found', path: url.pathname }));
  }
});

server.listen(PORT, () => {
  const config = getAiConfig();
  console.log('================================================================');
  console.log(`🚀 CodeFlow Local Development Server running on http://localhost:${PORT}`);
  console.log('================================================================');
  console.log(`- Health Check Endpoint   : http://localhost:${PORT}/api/ai/health`);
  console.log(`- Verification Endpoint   : http://localhost:${PORT}/api/ai/verify`);
  console.log(`- Generation Endpoint     : http://localhost:${PORT}/api/ai/generate`);
  console.log(`- Explanation Endpoint    : http://localhost:${PORT}/api/ai/explain`);
  console.log(`- Model Configured        : ${config.model}`);
  console.log(`- API Key Status          : ${isApiKeyConfigured() ? 'Configured' : 'Missing (Add to .env.local)'}`);
  console.log('================================================================\n');
});
