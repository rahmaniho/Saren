#!/usr/bin/env node
/*
 * SAREN Label Bridge — پل چاپ محلی (Local Print Bridge)
 * -----------------------------------------------------
 * یک سرور کوچک بدون وابستگی (فقط http/net داخلی نود) که روی کامپیوتر
 * کاربر اجرا می‌شود و دستورات چاپ حرارتی (TSPL/ZPL/EPL) را از مرورگر
 * (استودیو برچسب سارن) دریافت و مستقیم به چاپگر شبکه‌ای روی پورت 9100
 * ارسال می‌کند.
 *
 * اجرا:
 *   node label-bridge.js
 *   (اختیاری) SAREN_BRIDGE_PORT=4000 node label-bridge.js
 *
 * نکات امنیتی: فقط روی 127.0.0.1 گوش می‌دهد و فقط روی همان ماشین
 * قابل دسترسی است؛ از شبکه خارجی قابل اتصال نیست.
 */
'use strict';

const http = require('http');
const net = require('net');

const PORT = parseInt(process.env.SAREN_BRIDGE_PORT || '39871', 10);
const HOST = '127.0.0.1';
const MAX_BODY = 5 * 1024 * 1024; // 5MB

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = (req.url || '').split('?')[0];

  if (req.method === 'GET' && (url === '/health' || url === '/')) {
    return json(res, 200, { ok: true, service: 'saren-label-bridge', version: 1 });
  }

  if (req.method === 'POST' && url === '/print') {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => {
      let payload;
      try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch (e) { return json(res, 400, { ok: false, error: 'JSON نامعتبر' }); }

      const hostPort = String(payload.host || '').trim();
      const port = parseInt(payload.port || '9100', 10);
      const data = typeof payload.raw === 'string' ? payload.raw : (typeof payload.data === 'string' ? payload.data : '');
      if (!hostPort || !data) return json(res, 400, { ok: false, error: 'host و raw الزامی است' });

      const sock = net.connect({ host: hostPort, port: port }, () => {
        sock.write(data, 'latin1', () => {
          sock.end();
          json(res, 200, { ok: true, sentBytes: Buffer.byteLength(data, 'latin1') });
        });
      });
      sock.setTimeout(8000);
      sock.on('timeout', () => { sock.destroy(); json(res, 504, { ok: false, error: 'مهلت اتصال به چاپگر تمام شد (timeout)' }); });
      sock.on('error', (err) => {
        if (!res.writableEnded) json(res, 502, { ok: false, error: 'اتصال به چاپگر برقرار نشد: ' + err.message });
      });
    });
    req.on('error', () => { if (!res.writableEnded) json(res, 400, { ok: false, error: 'خطا در دریافت درخواست' }); });
    return;
  }

  json(res, 404, { ok: false, error: 'مسیر یافت نشد' });
});

server.listen(PORT, HOST, () => {
  console.log('SAREN Label Bridge روی http://' + HOST + ':' + PORT + ' آماده است.');
  console.log('در سارن: استودیو برچسب ← مدیریت چاپگرها ← نوع اتصال: پل چاپ محلی (IP چاپگر و پورت 9100).');
});
