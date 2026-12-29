const { Readable } = require('stream');
const handler = require('../../api/index.js');

function getRequestUrl(event) {
  let pathname = event.path || '/';
  // Strip Netlify function prefix if Netlify forwarded via splat
  const fnPrefix = '/.netlify/functions/server';
  if (pathname === fnPrefix || pathname === `${fnPrefix}/`) {
    pathname = '/';
  } else if (pathname.startsWith(`${fnPrefix}/`)) {
    pathname = pathname.slice(fnPrefix.length);
  }
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;

  let query = '';
  if (event.rawQuery) {
    query = event.rawQuery;
  } else if (event.rawUrl) {
    try {
      const u = new URL(event.rawUrl);
      if (u.search) query = u.search.slice(1);
    } catch (_) {}
  } else if (event.multiValueQueryStringParameters) {
    const params = new URLSearchParams();
    for (const [k, vals] of Object.entries(event.multiValueQueryStringParameters)) {
      if (Array.isArray(vals)) vals.forEach((v) => params.append(k, v));
    }
    query = params.toString();
  } else if (event.queryStringParameters) {
    query = new URLSearchParams(event.queryStringParameters).toString();
  }

  return query ? `${pathname}?${query}` : pathname;
}

exports.handler = async (event) => {
  const url = getRequestUrl(event);
  const method = (event.httpMethod || 'GET').toUpperCase();

  const headers = {};
  if (event.headers) {
    for (const [k, v] of Object.entries(event.headers)) {
      if (v != null) headers[k.toLowerCase()] = String(v);
    }
  }

  const bodyBuf = event.body
    ? Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8')
    : Buffer.alloc(0);

  const req = new Readable({
    read() {
      if (bodyBuf.length) this.push(bodyBuf);
      this.push(null);
    },
  });
  req.url = url;
  req.method = method;
  req.headers = headers;
  req.socket = { remoteAddress: headers['x-nf-client-connection-ip'] || headers['x-forwarded-for'] || '' };

  return new Promise((resolve) => {
    const outHeaders = {};
    const multiValueHeaders = {};
    const chunks = [];
    let statusCode = 200;
    let finished = false;

    const setHeader = (name, value) => {
      const key = String(name);
      const lower = key.toLowerCase();
      if (Array.isArray(value)) {
        multiValueHeaders[key] = value.map(String);
        delete outHeaders[lower];
      } else if (lower === 'set-cookie') {
        if (!multiValueHeaders['Set-Cookie']) multiValueHeaders['Set-Cookie'] = [];
        multiValueHeaders['Set-Cookie'].push(String(value));
      } else {
        outHeaders[lower] = String(value);
      }
    };

    const res = {
      get statusCode() { return statusCode; },
      set statusCode(v) { statusCode = Number(v) || 200; },
      headersSent: false,
      setHeader,
      getHeader(name) {
        return outHeaders[String(name).toLowerCase()];
      },
      removeHeader(name) {
        delete outHeaders[String(name).toLowerCase()];
      },
      writeHead(code, hdrs) {
        statusCode = Number(code) || 200;
        if (hdrs && typeof hdrs === 'object') {
          for (const [k, v] of Object.entries(hdrs)) setHeader(k, v);
        }
        return res;
      },
      write(chunk, encoding) {
        if (chunk == null) return true;
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
        return true;
      },
      end(chunk, encoding) {
        if (finished) return res;
        finished = true;
        res.headersSent = true;
        if (chunk != null) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
        }
        const buf = Buffer.concat(chunks);
        const ct = String(outHeaders['content-type'] || '').toLowerCase();
        const isBinary = Boolean(ct) && !/(text|json|xml|javascript|svg|charset)/.test(ct);
        resolve({
          statusCode,
          headers: outHeaders,
          ...(Object.keys(multiValueHeaders).length ? { multiValueHeaders } : {}),
          body: isBinary ? buf.toString('base64') : buf.toString('utf8'),
          isBase64Encoded: isBinary,
        });
        return res;
      },
    };

    Promise.resolve()
      .then(() => handler(req, res))
      .catch((err) => {
        if (!finished) {
          finished = true;
          resolve({
            statusCode: 500,
            headers: { 'content-type': 'text/plain; charset=utf-8' },
            body: `Internal Server Error: ${err && err.message ? err.message : err}`,
          });
        }
      });
  });
};
