// Узнаёт внешний IP и отдаёт его боту, который открыл страницу. Ничего не хранит.
const el = id => document.getElementById(id);
const tg = window.Telegram && window.Telegram.WebApp;
const inTelegram = !!tg && tg.platform !== 'unknown';

async function read(url) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 6000);
  try { return await (await fetch(url, { signal: stop.signal, cache: 'no-store' })).text(); }
  catch (e) { return ''; }
  finally { clearTimeout(timer); }
}
// IPv4 и адрес, который выберет само устройство: при IPv6 они разные, сайт может увидеть любой
async function findIps() {
  const ips = (await Promise.all(['https://api.ipify.org/', 'https://api64.ipify.org/'].map(read))).map(s => s.trim()).filter(s => /^[0-9a-f.:]{3,45}$/i.test(s));
  if (!ips.length) { const m = (await read('https://one.one.one.one/cdn-cgi/trace')).match(/^ip=([0-9a-f.:]+)$/im); if (m) ips.push(m[1]); }
  return [...new Set(ips)];
}
async function run() {
  el('retry').hidden = true; el('note').textContent = ''; el('ip').textContent = 'Определяю IP…';
  const ips = await findIps();
  if (!ips.length) {
    el('ip').textContent = 'Не получилось определить IP';
    el('note').textContent = 'Проверь интернет или VPN.'; el('retry').hidden = false; return;
  }
  el('ip').textContent = ips.join(' · ');
  if (inTelegram) tg.sendData(JSON.stringify({ ips }));   // бот получит данные, страница закроется сама
}
el('retry').addEventListener('click', run);
if (inTelegram) tg.ready();
run();
