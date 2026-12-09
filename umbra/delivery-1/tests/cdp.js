'use strict';

const http = require('http');
const net = require('net');
const crypto = require('crypto');
const { spawn } = require('child_process');

/**
 * Minimal zero-dependency Chrome DevTools Protocol (CDP) client over raw TCP WebSocket.
 */
class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.socket = null;
    this.buffer = Buffer.alloc(0);
    this.closed = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const u = new URL(this.wsUrl);
      const key = crypto.randomBytes(16).toString('base64');
      const socket = net.createConnection({ host: u.hostname, port: Number(u.port) }, () => {
        const req = [
          `GET ${u.pathname}${u.search} HTTP/1.1`,
          `Host: ${u.host}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Key: ${key}`,
          'Sec-WebSocket-Version: 13',
          '\r\n'
        ].join('\r\n');
        socket.write(req);
      });

      let upgraded = false;
      let headerBuf = Buffer.alloc(0);

      socket.on('error', (err) => {
        if (!upgraded) reject(err);
        else this._rejectAll(err);
      });

      socket.on('close', () => {
        this.closed = true;
        this._rejectAll(new Error('CDP WebSocket closed'));
      });

      socket.on('data', (chunk) => {
        if (!upgraded) {
          headerBuf = Buffer.concat([headerBuf, chunk]);
          const idx = headerBuf.indexOf('\r\n\r\n');
          if (idx !== -1) {
            const headers = headerBuf.slice(0, idx).toString('utf8');
            if (!headers.startsWith('HTTP/1.1 101')) {
              reject(new Error('WebSocket upgrade failed: ' + headers.split('\r\n')[0]));
              socket.destroy();
              return;
            }
            upgraded = true;
            this.socket = socket;
            const rest = headerBuf.slice(idx + 4);
            if (rest.length > 0) this._onWsData(rest);
            resolve(this);
          }
        } else {
          this._onWsData(chunk);
        }
      });
    });
  }

  _rejectAll(err) {
    for (const { reject } of this.pending.values()) reject(err);
    this.pending.clear();
  }

  _onWsData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (this.buffer.length >= 2) {
      const b0 = this.buffer[0];
      const b1 = this.buffer[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buffer.length < 4) return;
        len = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buffer.length < 10) return;
        len = Number(this.buffer.readBigUInt64BE(2));
        offset = 10;
      }
      if (masked) offset += 4;
      if (this.buffer.length < offset + len) return;

      let payload = this.buffer.slice(offset, offset + len);
      if (masked) {
        const maskKey = this.buffer.slice(offset - 4, offset);
        for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i & 3];
      }
      this.buffer = this.buffer.slice(offset + len);

      if (opcode === 0x8) {
        this.close();
        return;
      } else if (opcode === 0x9) {
        this._sendFrame(0xA, payload);
      } else if (opcode === 0x1) {
        let msg;
        try { msg = JSON.parse(payload.toString('utf8')); } catch { continue; }
        if (msg.id !== undefined) {
          const p = this.pending.get(msg.id);
          if (p) {
            this.pending.delete(msg.id);
            if (msg.error) p.reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
            else p.resolve(msg.result);
          }
        } else if (msg.method) {
          const ls = this.listeners.get(msg.method);
          if (ls) for (const fn of ls) fn(msg.params);
        }
      }
    }
  }

  _sendFrame(opcode, payloadBuf) {
    if (this.closed || !this.socket) return;
    const len = payloadBuf.length;
    const maskKey = crypto.randomBytes(4);
    let header;
    if (len < 126) {
      header = Buffer.alloc(6);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | len;
      maskKey.copy(header, 2);
    } else if (len < 65536) {
      header = Buffer.alloc(8);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(len, 2);
      maskKey.copy(header, 4);
    } else {
      header = Buffer.alloc(14);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(len), 2);
      maskKey.copy(header, 10);
    }
    const masked = Buffer.allocUnsafe(len);
    for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ maskKey[i & 3];
    this.socket.write(Buffer.concat([header, masked]));
  }

  send(method, params = {}, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout (${timeoutMs}ms) on ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
      const data = Buffer.from(JSON.stringify({ id, method, params }), 'utf8');
      this._sendFrame(0x1, data);
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  off(method, fn) {
    const ls = this.listeners.get(method);
    if (!ls) return;
    const i = ls.indexOf(fn);
    if (i >= 0) ls.splice(i, 1);
  }

  close() {
    if (!this.closed) {
      this.closed = true;
      if (this.socket) {
        try { this.socket.end(); } catch {}
      }
    }
  }
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function launchChromium(options = {}) {
  const bin = options.executablePath || '/usr/bin/chromium';
  const port = options.port || (9222 + Math.floor(Math.random() * 1000));
  const args = [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-default-apps',
    '--disable-sync',
    '--metrics-recording-only',
    '--no-first-run',
    '--window-size=800,600',
    '--force-device-scale-factor=1',
    'about:blank'
  ];

  const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', (d) => stderr += d.toString());

  let versionInfo = null;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      versionInfo = await httpGetJson(`http://127.0.0.1:${port}/json/version`);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  if (!versionInfo) {
    proc.kill('SIGKILL');
    throw new Error('Failed to start Chromium CDP: ' + stderr);
  }

  const targets = await httpGetJson(`http://127.0.0.1:${port}/json/list`);
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) {
    proc.kill('SIGKILL');
    throw new Error('No page target found');
  }

  const client = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await client.connect();
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: 800,
    height: 600,
    deviceScaleFactor: 1,
    mobile: false
  });

  return {
    proc,
    port,
    client,
    browserVersion: versionInfo.Browser || 'Chromium (unknown)',
    async eval(expression, awaitPromise = true) {
      const res = await client.send('Runtime.evaluate', {
        expression,
        awaitPromise,
        returnByValue: true
      });
      if (res.exceptionDetails) {
        const txt = res.exceptionDetails.exception
          ? (res.exceptionDetails.exception.description || res.exceptionDetails.exception.value)
          : res.exceptionDetails.text;
        throw new Error('JS Eval Error: ' + txt);
      }
      return res.result ? res.result.value : undefined;
    },
    async navigate(url) {
      const loaded = new Promise((resolve) => {
        const handler = () => { client.off('Page.loadEventFired', handler); resolve(); };
        client.on('Page.loadEventFired', handler);
      });
      await client.send('Page.navigate', { url });
      await loaded;
    },
    async close() {
      client.close();
      try { proc.kill('SIGTERM'); } catch {}
      await new Promise((r) => setTimeout(r, 150));
      try { proc.kill('SIGKILL'); } catch {}
    }
  };
}

module.exports = { CDPClient, launchChromium };
