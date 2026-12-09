'use strict';
const fs = require('fs');
const http = require('http');
const net = require('net');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { HTML_PATH, recordResult } = require('./lib/harness');

function findBrowser() {
  for (const p of ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

// Minimal RFC 6455 WebSocket client for CDP in pure Node
function connectCDP(wsUrl) {
  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl);
    const sock = net.createConnection(Number(u.port), u.hostname, () => {
      const key = crypto.randomBytes(16).toString('base64');
      sock.write(
        `GET ${u.pathname} HTTP/1.1\r\n` +
        `Host: ${u.host}\r\n` +
        `Upgrade: websocket\r\n` +
        `Connection: Upgrade\r\n` +
        `Sec-WebSocket-Key: ${key}\r\n` +
        `Sec-WebSocket-Version: 13\r\n\r\n`
      );
    });

    let buf = Buffer.alloc(0);
    let upgraded = false;
    let nextId = 1;
    const pending = new Map();
    const listeners = [];

    function sendFrame(text) {
      const data = Buffer.from(text, 'utf8');
      const mask = crypto.randomBytes(4);
      const len = data.length;
      let header;
      if (len < 126) {
        header = Buffer.alloc(6);
        header[0] = 0x81; header[1] = 0x80 | len;
        mask.copy(header, 2);
      } else if (len < 65536) {
        header = Buffer.alloc(8);
        header[0] = 0x81; header[1] = 0x80 | 126;
        header.writeUInt16BE(len, 2);
        mask.copy(header, 4);
      } else {
        header = Buffer.alloc(14);
        header[0] = 0x81; header[1] = 0x80 | 127;
        header.writeBigUInt64BE(BigInt(len), 2);
        mask.copy(header, 10);
      }
      const masked = Buffer.alloc(len);
      for (let i = 0; i < len; i++) masked[i] = data[i] ^ mask[i & 3];
      sock.write(Buffer.concat([header, masked]));
    }

    function parseFrames() {
      while (buf.length >= 2) {
        const b1 = buf[0], b2 = buf[1];
        let payloadLen = b2 & 0x7f;
        let offset = 2;
        if (payloadLen === 126) {
          if (buf.length < 4) return;
          payloadLen = buf.readUInt16BE(2);
          offset = 4;
        } else if (payloadLen === 127) {
          if (buf.length < 10) return;
          payloadLen = Number(buf.readBigUInt64BE(2));
          offset = 10;
        }
        if (buf.length < offset + payloadLen) return;
        const payload = buf.slice(offset, offset + payloadLen);
        buf = buf.slice(offset + payloadLen);
        if ((b1 & 0x0f) === 0x01) {
          const msg = JSON.parse(payload.toString('utf8'));
          if (msg.id && pending.has(msg.id)) {
            const p = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) p.reject(new Error(msg.error.message));
            else p.resolve(msg.result);
          } else {
            listeners.forEach(fn => fn(msg));
          }
        }
      }
    }

    sock.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx !== -1) {
          upgraded = true;
          buf = buf.slice(idx + 4);
          resolve({
            call(method, params) {
              return new Promise((res, rej) => {
                const id = nextId++;
                pending.set(id, { resolve: res, reject: rej });
                sendFrame(JSON.stringify({ id, method, params: params || {} }));
              });
            },
            onEvent(fn) { listeners.push(fn); },
            close() { sock.destroy(); }
          });
          parseFrames();
        }
      } else {
        parseFrames();
      }
    });
    sock.on('error', reject);
  });
}

async function run() {
  const browserPath = findBrowser();
  if (!browserPath) {
    console.log('SKIPPED (no headless browser binary found)');
    recordResult({ test: 'Browser_E2E', pass: false, skipped: true, reason: 'no browser driver' });
    return true;
  }

  const userDir = '/tmp/faraday-cdp-' + Date.now();
  fs.mkdirSync(userDir, { recursive: true });
  const proc = spawn(browserPath, [
    '--headless', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0',
    `--user-data-dir=${userDir}`, 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  let cdp = null;
  try {
    const wsUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('CDP startup timeout')), 10000);
      let stderr = '';
      proc.stderr.on('data', d => {
        stderr += d.toString();
        const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          const u = new URL(m[1]);
          http.get(`http://${u.hostname}:${u.port}/json/list`, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
              const list = JSON.parse(body);
              const page = list.find(x => x.type === 'page') || list[0];
              resolve(page.webSocketDebuggerUrl);
            });
          }).on('error', reject);
        }
      });
    });

    cdp = await connectCDP(wsUrl);
    const consoleErrors = [];
    const networkReqs = [];
    cdp.onEvent(ev => {
      if (ev.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(ev.params.exceptionDetails.text);
      } else if (ev.method === 'Runtime.consoleAPICalled' && ev.params.type === 'error') {
        consoleErrors.push(ev.params.args.map(a => a.value || a.description).join(' '));
      } else if (ev.method === 'Network.requestWillBeSent') {
        const u = ev.params.request.url;
        if (!u.startsWith('file://') && !u.startsWith('blob:') && !u.startsWith('data:')) {
          networkReqs.push(u);
        }
      }
    });

    await cdp.call('Page.enable');
    await cdp.call('Runtime.enable');
    await cdp.call('Network.enable');

    const loadProm = new Promise(res => {
      cdp.onEvent(ev => { if (ev.method === 'Page.loadEventFired') res(); });
    });
    await cdp.call('Page.navigate', { url: 'file://' + HTML_PATH });
    await loadProm;

    const evalRes = await cdp.call('Runtime.evaluate', {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async function() {
        const F = window.__FARADAY__;
        const views = ['schematic', 'library', 'pcb', 'netlist', 'sweep', 'audio', 'verify'];
        const viewRes = {};
        for (const v of views) {
          F.setView(v);
          viewRes[v] = F.viewVisible(v);
        }
        const demos = ['chua', 'fuzz', 'bjt_amp', 'rlc', 'bridge', 'multivib', 'cmos'];
        const demoRes = {};
        for (const k of demos) {
          demoRes[k] = F.loadDemo(k).ok === true;
        }
        F.setView('verify');
        const bench = await F.runBench();
        return { version: F.version, viewRes, demoRes, benchCount: bench.length, benchAllPass: bench.every(r => r.pass), bench };
      })()`
    });

    const val = evalRes.result.value;
    const allViewsOk = Object.values(val.viewRes).every(Boolean);
    const allDemosOk = Object.values(val.demoRes).every(Boolean);
    const pass = consoleErrors.length === 0 && networkReqs.length === 0 &&
      allViewsOk && allDemosOk && val.benchCount >= 18 && val.benchAllPass;

    recordResult({
      test: 'Browser_E2E',
      pass,
      browser: browserPath,
      consoleErrors,
      networkReqs,
      allViewsOk,
      allDemosOk,
      benchCount: val.benchCount,
      benchAllPass: val.benchAllPass
    });
    console.log(`${pass ? 'PASS' : 'FAIL'} Browser_E2E: consoleErr=${consoleErrors.length} netReq=${networkReqs.length} views=${allViewsOk} demos=${allDemosOk} bench=${val.benchCount} pass=${val.benchAllPass}`);
    return pass;
  } finally {
    if (cdp) cdp.close();
    proc.kill('SIGKILL');
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (_) {}
  }
}

if (require.main === module) {
  run().then(ok => process.exit(ok ? 0 : 1)).catch(e => { console.error(e); process.exit(1); });
}
module.exports = { run };
