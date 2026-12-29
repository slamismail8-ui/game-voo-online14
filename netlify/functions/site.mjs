import { Readable } from 'node:stream';
import handler from '../../api/index.js';

// Runs the existing Node-style (req, res) handler, written for Vercel, as a
// Netlify Function by translating to and from Web Request/Response.
export default async (request) => {
  const url = new URL(request.url);
  const body = Buffer.from(await request.arrayBuffer());

  const req = Readable.from(body.length ? [body] : []);
  req.method = request.method;
  req.url = url.pathname + url.search;
  req.headers = { host: url.host, ...Object.fromEntries(request.headers) };

  return new Promise((resolve, reject) => {
    const headers = new Headers();
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        headers.set(name, value);
      },
      end(payload) {
        const noBody = request.method === 'HEAD' || [204, 304].includes(res.statusCode);
        resolve(new Response(noBody ? null : (payload ?? ''), { status: res.statusCode, headers }));
      },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
};

export const config = {
  path: '/*',
  preferStatic: true,
};
