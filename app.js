// Узнаёт внешний IP, страну, систему и модель Android и отдаёт их боту, который открыл страницу. Ничего не хранит.
const el = id => document.getElementById(id);
const tg = window.Telegram && window.Telegram.WebApp;
const inTelegram = !!tg && tg.platform !== 'unknown';

function system() {   // iPad называет себя Mac, выдаёт его сенсорный экран
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return /Macintosh/.test(ua) ? (navigator.maxTouchPoints > 1 ? 'ios' : 'macos') : '';
}
async function read(url) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 6000);
  try { return await (await fetch(url, { signal: stop.signal, cache: 'no-store' })).text(); }
  catch (e) { return ''; }
  finally { clearTimeout(timer); }
}
// IPv4 и адрес, который выберет само устройство: при IPv6 они разные, сайт может увидеть любой
async function findIps() {
  const [a, b, trace] = await Promise.all(['https://api.ipify.org/', 'https://api64.ipify.org/', 'https://one.one.one.one/cdn-cgi/trace'].map(read));
  const ips = [a, b].map(s => s.trim()).filter(s => /^[0-9a-f.:]{3,45}$/i.test(s));
  const ip = trace.match(/^ip=([0-9a-f.:]+)$/im), loc = trace.match(/^loc=([A-Z]{2})$/m);
  if (!ips.length && ip) ips.push(ip[1]);
  // Telegram на Android дописывает модель в User-Agent; на iPhone её узнать нельзя
  const ua = navigator.userAgent.match(/Telegram-Android\/\S+ \(([^;]+); (Android [\d.]+)/);
  const os = system();
  return { ips: [...new Set(ips)], ...(os ? { os } : {}), ...(loc ? { geo: loc[1] } : {}), ...(ua ? { dev: `${ua[1].trim()}, ${ua[2]}` } : {}) };
}
async function run() {
  el('retry').hidden = true; el('note').textContent = ''; el('ip').textContent = 'Определяю IP…';
  const info = await findIps(), ips = info.ips;
  if (!ips.length) {
    el('ip').textContent = 'Не получилось определить IP';
    el('note').textContent = 'Проверь интернет или VPN.'; el('retry').hidden = false; return;
  }
  el('ip').textContent = ips.join(' · ');
  el('note').textContent = [info.geo, info.dev].filter(Boolean).join(' · ');
  if (inTelegram) tg.sendData(JSON.stringify(info));   // бот получит данные, страница закроется сама
}
el('retry').addEventListener('click', run);
if (inTelegram) tg.ready();
run();
