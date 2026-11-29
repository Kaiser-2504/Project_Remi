import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import lighthouse, { generateReport } from 'lighthouse';
import puppeteer from 'puppeteer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROUTES = [
  { name: 'home', path: '/' },
  { name: 'lich', path: '/lich' },
  { name: 'thong-ke', path: '/thong-ke' },
];
const PROFILES = [
  { name: 'mobile', width: 390, height: 844, mobile: true },
];
const SENSITIVE_FIELD = /(?:cookie|set-cookie|authorization|password)/i;
const SENSITIVE_HEADER = /^(?:cookie|set-cookie|authorization|proxy-authorization)$/i;
const REDACTED = '[REDACTED]';

function readConfig() {
  const names = [
    'LIGHTHOUSE_BASE_URL',
    'LIGHTHOUSE_LOGIN_PATH',
    'LIGHTHOUSE_USERNAME',
    'LIGHTHOUSE_PASSWORD',
  ];
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required Lighthouse configuration: ${missing.join(', ')}`);
  }

  let base;
  try {
    base = new URL(process.env.LIGHTHOUSE_BASE_URL);
  } catch {
    throw new Error('LIGHTHOUSE_BASE_URL must be an absolute http(s) URL.');
  }
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (base.protocol !== 'http:' || !isLoopback || base.port !== '3000' ||
      base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
    throw new Error('LIGHTHOUSE_BASE_URL must be a local http origin on port 3000, without credentials, path, query, or fragment.');
  }
  if (!process.env.LIGHTHOUSE_LOGIN_PATH.startsWith('/') || process.env.LIGHTHOUSE_LOGIN_PATH.startsWith('//')) {
    throw new Error('LIGHTHOUSE_LOGIN_PATH must be a same-origin path beginning with one slash.');
  }

  return {
    base,
    loginUrl: new URL(process.env.LIGHTHOUSE_LOGIN_PATH, base.origin),
    username: process.env.LIGHTHOUSE_USERNAME,
    password: process.env.LIGHTHOUSE_PASSWORD,
  };
}

function findBrowserExecutable() {
  if (process.env.CHROME_PATH) {
    if (!existsSync(process.env.CHROME_PATH)) {
      throw new Error('CHROME_PATH does not point to an existing browser executable.');
    }
    return process.env.CHROME_PATH;
  }

  const programFiles = process.env.ProgramFiles;
  const programFilesX86 = process.env['ProgramFiles(x86)'];
  const localAppData = process.env.LOCALAPPDATA;
  const candidates = [
    programFiles && path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    programFilesX86 && path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    localAppData && path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    programFiles && path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    programFilesX86 && path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    localAppData && path.join(localAppData, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ].filter(Boolean);
  const executable = candidates.find((candidate) => existsSync(candidate));
  if (!executable) {
    throw new Error('Chrome or Edge was not found. Install one or set CHROME_PATH to its executable.');
  }
  return executable;
}

function sanitize(value, key = '', secrets = []) {
  if (SENSITIVE_FIELD.test(key)) return REDACTED;
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (item && typeof item === 'object' && SENSITIVE_HEADER.test(String(item.name || ''))) {
        return { ...sanitize(item, '', secrets), value: REDACTED };
      }
      return sanitize(item, '', secrets);
    });
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [
      name, sanitize(item, name, secrets),
    ]));
  }
  if (typeof value === 'string') {
    return secrets.reduce((text, secret) => secret ? text.replaceAll(secret, REDACTED) : text, value);
  }
  return value;
}

async function authenticate(page, config) {
  await page.goto(config.loginUrl.href, { waitUntil: 'networkidle2', timeout: 60000 });
  if (new URL(page.url()).origin !== config.base.origin) {
    throw new Error('Login page redirected outside LIGHTHOUSE_BASE_URL origin.');
  }

  await page.waitForSelector('#a-email', { timeout: 30000 })
    .catch(() => { throw new Error('Login form was not found at LIGHTHOUSE_LOGIN_PATH.'); });
  await page.type('#a-email', config.username);
  await page.type('#a-pw', config.password);
  await page.click('#a-go');
  await page.waitForFunction(
    () => document.querySelector('#welcome')?.hidden === true,
    { timeout: 30000 },
  ).catch(() => { throw new Error('Lighthouse login failed; credentials were not logged.'); });

  const sessionStatus = await page.evaluate(async () => {
    const response = await fetch('/api/me', { credentials: 'same-origin' });
    return response.status;
  });
  if (sessionStatus !== 200) {
    throw new Error(`Lighthouse session check failed (HTTP ${sessionStatus}).`);
  }

  const cookies = await page.cookies();
  return [config.username, config.password, ...cookies.map((cookie) => cookie.value)];
}

async function assertRouteIsAuthenticated(page, url, route) {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  const requiresLogin = await page.evaluate(() => document.body.innerText.includes('Cần đăng nhập'));
  if (requiresLogin) throw new Error(`Authenticated session was rejected for ${route.path}.`);
}

async function runAudit(page, url, profile) {
  await page.setViewport({
    width: profile.width,
    height: profile.height,
    deviceScaleFactor: 1,
    isMobile: profile.mobile,
    hasTouch: profile.mobile,
  });
  const session = await page.createCDPSession();
  await session.send('Network.clearBrowserCache');
  await session.detach();
  const result = await lighthouse(url, {
    logLevel: 'error',
    output: 'json',
    onlyCategories: ['performance'],
    formFactor: profile.mobile ? 'mobile' : 'desktop',
    screenEmulation: {
      mobile: profile.mobile,
      width: profile.width,
      height: profile.height,
      deviceScaleFactor: 1,
      disabled: false,
    },
    throttlingMethod: 'simulate',
    disableStorageReset: true,
  }, undefined, page);
  if (!result || !result.lhr) throw new Error(`Lighthouse produced no result for ${url}.`);
  return result.lhr;
}

async function main() {
  const phase = process.argv[2];
  if (!['before', 'after'].includes(phase)) {
    throw new Error('Usage: npm run lighthouse -- before|after');
  }
  const config = readConfig();
  const executablePath = findBrowserExecutable();
  const reportRoot = path.join(ROOT, 'docs', 'lighthouse', phase);

  for (const profile of PROFILES) {
    const browser = await puppeteer.launch({
      headless: true,
      executablePath,
      args: ['--disable-dev-shm-usage'],
    });
    try {
      const page = await browser.newPage();
      await page.setViewport({
        width: profile.width,
        height: profile.height,
        deviceScaleFactor: 1,
        isMobile: profile.mobile,
        hasTouch: profile.mobile,
      });
      await page.setBypassServiceWorker(true);
      const secrets = await authenticate(page, config);
      for (const route of ROUTES) {
        const url = new URL(route.path, config.base.origin).href;
        await assertRouteIsAuthenticated(page, url, route);
        for (let run = 1; run <= 3; run += 1) {
          const lhr = await runAudit(page, url, profile);
          const cleaned = sanitize(lhr, '', secrets);
          const folder = path.join(reportRoot, profile.name, route.name);
          await mkdir(folder, { recursive: true });
          const stem = `run-${run}`;
          await writeFile(path.join(folder, `${stem}.json`), JSON.stringify(cleaned, null, 2));
          await writeFile(path.join(folder, `${stem}.html`), generateReport(cleaned, 'html'));
          process.stdout.write(`Saved ${phase}/${profile.name}/${route.name}/${stem}\n`);
        }
      }
    } finally {
      await browser.close();
    }
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
