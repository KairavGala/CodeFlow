/**
 * CodeFlow — Local Development API Server
 * 
 * Provides a lightweight local runner for Vercel Serverless Functions
 * without requiring the global Vercel CLI.
 * 
 * Command: npm run dev
 */

import http from 'http';
import healthHandler from '../api/ai/health.js';
import verifyHandler from '../api/ai/verify.js';
import explainHandler from '../api/ai/explain.js';
import generateHandler from '../api/ai/generate.js';
import { getAiConfig } from '../server/config/ai.js';

const PORT = parseInt(process.env.PORT || '3000', 10);

function adaptResponse(res: http.ServerResponse): any {
  const customRes: any = res;
  customRes.status = (code: number) => {
    res.statusCode = code;
    return customRes;
  };
  customRes.json = (data: any) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data, null, 2));
    return customRes;
  };
  return customRes;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const adaptedRes = adaptResponse(res);

  // Set CORS headers for local development
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Route 1: GET /api/ai/health
  if (url.pathname === '/api/ai/health') {
    return healthHandler(req as any, adaptedRes);
  }

  // Route 2: POST /api/ai/verify
  if (url.pathname === '/api/ai/verify') {
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk;
    });
    req.on('end', async () => {
      try {
        (req as any).body = bodyData ? JSON.parse(bodyData) : {};
      } catch {
        (req as any).body = bodyData;
      }
      return verifyHandler(req as any, adaptedRes);
    });
    return;
  }

  // Route 3: POST /api/ai/explain
  if (url.pathname === '/api/ai/explain') {
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk;
    });
    req.on('end', async () => {
      try {
        (req as any).body = bodyData ? JSON.parse(bodyData) : {};
      } catch {
        (req as any).body = bodyData;
      }
      return explainHandler(req as any, adaptedRes);
    });
    return;
  }

  // Route 4: POST /api/ai/generate
  if (url.pathname === '/api/ai/generate') {
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk;
    });
    req.on('end', async () => {
      try {
        (req as any).body = bodyData ? JSON.parse(bodyData) : {};
      } catch {
        (req as any).body = bodyData;
      }
      return generateHandler(req as any, adaptedRes);
    });
    return;
  }

  // Default Not Found
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'Not Found', path: url.pathname }));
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
  console.log(`- API Key Status          : ${config.apiKey ? 'Configured' : 'Missing (Add to .env.local)'}`);
  console.log('================================================================\n');
});
