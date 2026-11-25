/**
 * CodeFlow — Shared Local API Dispatcher
 * 
 * Routes incoming HTTP requests for /api/ai/* endpoints to the corresponding
 * serverless function handlers in local development (Vite dev server, Vite preview,
 * and standalone dev-server.ts).
 */

import http from 'http';
import healthHandler from '../api/ai/health.js';
import verifyHandler from '../api/ai/verify.js';
import explainHandler from '../api/ai/explain.js';
import generateHandler from '../api/ai/generate.js';

export function adaptResponse(res: http.ServerResponse): any {
  const customRes: any = res;
  customRes.status = (code: number) => {
    res.statusCode = code;
    return customRes;
  };
  customRes.json = (data: any) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json');
    }
    res.end(JSON.stringify(data, null, 2));
    return customRes;
  };
  return customRes;
}

export function parseBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    if ((req as any).body !== undefined) {
      return resolve((req as any).body);
    }
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk;
    });
    req.on('end', () => {
      try {
        resolve(bodyData ? JSON.parse(bodyData) : {});
      } catch {
        resolve(bodyData);
      }
    });
    req.on('error', () => {
      resolve({});
    });
  });
}

/**
 * Dispatches an incoming request if it targets an /api/ai/* route.
 * Returns true if the route was handled, false otherwise.
 */
export async function dispatchApiRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<boolean> {
  const host = req.headers.host || 'localhost';
  const url = new URL(req.url || '/', `http://${host}`);
  const pathname = url.pathname;

  if (!pathname.startsWith('/api/ai/')) {
    return false;
  }

  // Set CORS headers for local development
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  const adaptedRes = adaptResponse(res);

  try {
    // 1. GET /api/ai/health
    if (pathname === '/api/ai/health') {
      await healthHandler(req as any, adaptedRes);
      return true;
    }

    // 2. POST /api/ai/verify
    if (pathname === '/api/ai/verify') {
      (req as any).body = await parseBody(req);
      await verifyHandler(req as any, adaptedRes);
      return true;
    }

    // 3. POST /api/ai/explain
    if (pathname === '/api/ai/explain') {
      (req as any).body = await parseBody(req);
      await explainHandler(req as any, adaptedRes);
      return true;
    }

    // 4. POST /api/ai/generate
    if (pathname === '/api/ai/generate') {
      (req as any).body = await parseBody(req);
      await generateHandler(req as any, adaptedRes);
      return true;
    }
  } catch (err: any) {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        success: false,
        error: {
          code: 'DEV_SERVER_ERROR',
          message: err?.message || 'Internal dev server error'
        }
      }));
    }
    return true;
  }

  // Fallthrough 404 for unknown /api/ai/*
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'Endpoint Not Found', path: pathname }));
  return true;
}
