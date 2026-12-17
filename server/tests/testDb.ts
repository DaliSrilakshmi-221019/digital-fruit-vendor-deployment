import { ChildProcess, spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';

const WINDOWS_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';

let mongodProc: ChildProcess | null = null;
let tempDbDir: string | null = null;
let memoryServerInstance: { getUri: () => string; stop: () => Promise<boolean> } | null = null;

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        const port = addr.port;
        server.close(() => resolve(port));
      } else {
        reject(new Error('Could not determine free port'));
      }
    });
    server.on('error', reject);
  });
}

function waitForPort(port: number, timeoutMs = 15000): Promise<void> {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      const socket = net.createConnection({ host: '127.0.0.1', port });
      socket.once('connect', () => {
        socket.destroy();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - started > timeoutMs) {
          reject(new Error(`Timed out waiting for mongod on port ${port}`));
          return;
        }
        setTimeout(tryConnect, 150);
      });
    };
    tryConnect();
  });
}

export async function startTestDb(): Promise<void> {
  process.env.NODE_ENV = 'test';

  if (fs.existsSync(WINDOWS_MONGOD_PATH)) {
    const port = await getFreePort();
    tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'freshflow-testdb-'));
    mongodProc = spawn(
      WINDOWS_MONGOD_PATH,
      ['--dbpath', tempDbDir, '--port', String(port), '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: 'ignore' }
    );
    await waitForPort(port);
    await mongoose.connect(`mongodb://127.0.0.1:${port}/freshflow_test`);
    return;
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServerInstance = await MongoMemoryServer.create();
  await mongoose.connect(memoryServerInstance.getUri());
}

export async function clearTestDb(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function stopTestDb(): Promise<void> {
  await mongoose.disconnect();

  if (mongodProc) {
    mongodProc.kill();
    mongodProc = null;
  }
  if (tempDbDir) {
    await new Promise((r) => setTimeout(r, 300));
    fs.rmSync(tempDbDir, { recursive: true, force: true });
    tempDbDir = null;
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
