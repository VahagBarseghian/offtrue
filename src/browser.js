/* Starts a browser that is already on this computer and speaks to it. No download, no library. */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const under = (roots, tails) => roots.filter(Boolean).flatMap((r) => tails.map((t) => join(r, t)));
function places() {
  const e = process.env;
  if (process.platform === 'win32') return under([e.ProgramFiles, e['ProgramFiles(x86)'], e.LOCALAPPDATA], ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'Chromium/Application/chrome.exe']);
  if (process.platform === 'darwin') return under(['/Applications', join(e.HOME ?? '', 'Applications')], ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Chromium.app/Contents/MacOS/Chromium']);
  return ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].flatMap((n) => { try { return [execFileSync('which', [n], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()]; } catch { return []; } });
}
/** The browser to use: the one you name, or the first that is installed. Null when there is none. */
export function findBrowser(named = process.env.OFFTRUE_BROWSER) {
  if (named) { if (!existsSync(named)) throw new Error(`no browser at ${named}`); return named; }
  return places().find((p) => existsSync(p)) ?? null;
}

export async function openBrowser(path) {
  const exe = findBrowser(path);
  if (!exe) throw new Error('no Chrome, Edge, or Chromium was found. Install one, or give its path with --browser');
  const home = mkdtempSync(join(tmpdir(), 'offtrue-'));
  const args = ['--headless', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', 'about:blank'];
  if (process.getuid?.() === 0) args.unshift('--no-sandbox'); // a container that runs as root has no other way
  const child = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((done, fail) => {
    let said = '';
    const late = setTimeout(() => fail(new Error('the browser did not answer within a minute')), 60000);
    child.stderr.on('data', (d) => { said += d; const m = said.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(late); done(m[1]); } });
    child.on('error', (e) => { clearTimeout(late); fail(new Error(`${exe} did not start: ${e.message}`)); });
    child.on('exit', (c) => { clearTimeout(late); fail(new Error(`the browser stopped at once (code ${c})`)); });
  }).catch(async (e) => { child.kill(); await clean(home); throw e; });

  const socket = new WebSocket(address), waiting = new Map(), listeners = new Set();
  let id = 0, closing;
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('the browser refused the connection')); });
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w?.fail(new Error(`${w.method}: ${m.error.message}`)); else w?.done(m.result); } else for (const l of listeners) l(m);
  };
  socket.onclose = () => { for (const w of waiting.values()) w.fail(new Error('the browser closed')); waiting.clear(); };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { if (socket.readyState !== WebSocket.OPEN) return fail(new Error('the browser closed')); const n = ++id; waiting.set(n, { done, fail, method }); socket.send(JSON.stringify({ id: n, method, params, sessionId })); });

  return {
    name: (await send('Browser.getVersion')).product.replace('Headless', '').replace('/', ' '),
    /** Opens a page of the given size: { send, on, run, close }. */
    async page({ width, height }) {
      const { browserContextId } = await send('Target.createBrowserContext'); // a first visit each time: nothing in the cache
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const mine = new Set(), to = (method, params) => send(method, params, sessionId);
      const hear = (m) => { if (m.sessionId === sessionId) for (const [name, f] of mine) if (m.method === name) f(m.params); };
      listeners.add(hear);
      const phone = width < 600;
      await Promise.all(['Page', 'Runtime', 'Network', 'DOM', 'CSS'].map((d) => to(`${d}.enable`)));
      await to('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await to('Emulation.setTouchEmulationEnabled', { enabled: phone });
      return {
        send: to,
        on: (name, f) => mine.add([name, f]),
        async run(f, ...values) {
          const r = await to('Runtime.evaluate', { expression: `(${f})(${values.map((v) => JSON.stringify(v)).join(',')})`, awaitPromise: true, returnByValue: true });
          if (r.exceptionDetails) throw new Error(`in the page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
          return r.result.value;
        },
        async close() { listeners.delete(hear); await send('Target.disposeBrowserContext', { browserContextId }); },
      };
    },
    close: () => (closing ??= (async () => {
      let late;
      if (child.exitCode === null && child.signalCode === null) {
        const over = new Promise((done) => child.once('exit', done));
        send('Browser.close').catch(() => {});
        await Promise.race([over, new Promise((r) => { late = setTimeout(r, 5000); })]); clearTimeout(late);
        if (child.exitCode === null) child.kill();
      }
      socket.close();
      await clean(home);
    })()),
  };
}
/** Deletes the profile. The browser lets go of its files a little after it stops, and later still on a busy computer: it is tried for ten seconds, then said. */
export async function clean(home, { tries = 40, pause = 250, remove = rmSync } = {}) {
  for (let i = 0; i < tries; i++) try { remove(home, { recursive: true, force: true }); return; } catch { await new Promise((r) => setTimeout(r, pause)); }
  process.emitWarning(`the temporary profile ${home} could not be deleted; you can delete it yourself`);
}
