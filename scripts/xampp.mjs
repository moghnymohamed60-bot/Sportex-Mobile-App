// Runs the whole system on this computer with the MySQL (MariaDB) of XAMPP. No Docker.
//   pnpm xampp            starts everything, and builds what was never built
//   pnpm xampp --build    builds again first, for example after a change
import { execSync, spawn } from 'node:child_process';
import { copyFileSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import path from 'node:path';
import { parseEnv } from 'node:util';

const root = path.join(import.meta.dirname, '..');
const api = path.join(root, 'apps/api');
const consoleApp = path.join(root, 'apps/console');
const web = path.join(root, 'apps/mobile/dist');

const stop = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};
const run = (command, cwd = root) => {
  try {
    execSync(command, { cwd, stdio: 'inherit' });
  } catch {
    stop(`This step failed: ${command}`);
  }
};
const answers = (port, host = 'localhost') =>
  new Promise((resolve) => {
    const socket = connect({ port, host, timeout: 2000 });
    const done = (result) => () => {
      socket.destroy();
      resolve(result);
    };
    socket.on('connect', done(true)).on('error', done(false)).on('timeout', done(false));
  });

if (!existsSync(path.join(root, 'node_modules'))) run('pnpm install');

const envFile = path.join(api, '.env');
if (!existsSync(envFile)) {
  copyFileSync(path.join(api, '.env.xampp.example'), envFile);
  console.log('Created apps/api/.env with the settings for XAMPP.');
}
const env = { ...parseEnv(readFileSync(envFile, 'utf8')), ...process.env };
if (!env.STORAGE_DIR || !env.MAIL_DIR) {
  stop(
    'apps/api/.env is set up for Docker. Rename it, then run this again to get the settings for XAMPP.',
  );
}

const database = new URL(env.DATABASE_URL);
if (!(await answers(Number(database.port || 3306), database.hostname))) {
  stop(
    `MySQL does not answer on ${database.host}. Press Start next to MySQL in the XAMPP Control Panel.`,
  );
}
const apiPort = Number(env.PORT ?? 3000);
for (const port of [apiPort, 3001, 8081]) {
  if (await answers(port)) stop(`Port ${port} is already in use. Is Sportex already running?`);
}

const built = [
  path.join(root, 'packages/shared/dist'),
  path.join(api, 'dist/src/main.js'),
  path.join(consoleApp, '.next/BUILD_ID'),
  path.join(web, 'index.html'),
].every((file) => existsSync(file));
if (!built || process.argv.includes('--build')) run('pnpm build');

run('pnpm db:migrate', api);
run('pnpm db:seed', api);

const children = [];
let ending = false;
const end = (code) => {
  if (ending) return;
  ending = true;
  for (const child of children) child.kill();
  process.exit(code);
};
const start = (name, args, cwd, extra = {}) => {
  const child = spawn(process.execPath, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extra },
  });
  child.on('exit', (code) => {
    if (!ending) console.error(`\nThe ${name} stopped (code ${code}).`);
    end(1);
  });
  children.push(child);
};
process.on('SIGINT', () => end(0));
process.on('SIGTERM', () => end(0));

start('API', ['--env-file=.env', 'dist/src/main.js'], api);
start(
  'console',
  ['node_modules/next/dist/bin/next', 'start', '--port', '3001', '--hostname', '127.0.0.1'],
  consoleApp,
  {
    CONSOLE_URL: env.CONSOLE_URL ?? 'http://localhost:3001',
    API_URL: `http://127.0.0.1:${apiPort}`,
    // The API serves the files itself.
    S3_PUBLIC_ENDPOINT: new URL(env.API_URL).origin,
  },
);

// The browser version of the app, with the rules of apps/mobile/nginx.conf. Only here may a
// frame show it, for /phone in a tab of the code editor. Nobody else can reach this address.
const types = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
createServer((request, response) => {
  let name;
  try {
    name = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  const isFile = (file) =>
    file.startsWith(web + path.sep) &&
    (statSync(file, { throwIfNoEntry: false })?.isFile() ?? false);
  let file =
    name === '/phone' ? path.join(import.meta.dirname, 'phone.html') : path.join(web, name);
  const lasting = /^\/(_expo\/static|assets)\//.test(name);
  if (name !== '/phone' && !isFile(file)) {
    if (lasting) {
      response.writeHead(404).end();
      return;
    }
    // Every other address is a screen of the app.
    file = path.join(web, 'index.html');
  }
  response.writeHead(200, {
    'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': lasting ? 'max-age=31536000' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  createReadStream(file).pipe(response);
}).listen(8081, '127.0.0.1');

for (let tries = 0; !((await answers(apiPort)) && (await answers(3001))); tries += 1) {
  if (tries > 120) {
    console.error('The API or the console did not start.');
    end(1);
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
}
console.log(`
Sportex is running.

  Member and coach app   http://localhost:8081
  The app in a phone     http://localhost:8081/phone
  Staff console          http://localhost:3001
  API documentation      http://localhost:${apiPort}/api/docs
  Emails                 ${path.resolve(api, env.MAIL_DIR)}
  Database               http://localhost/phpmyadmin (when Apache runs in XAMPP)

The demo accounts are in README.md. Press Ctrl+C to stop.
`);
