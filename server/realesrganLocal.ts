import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../tools/realesrgan');

function engineDir(): string | null {
  if (!fs.existsSync(root)) return null;
  const stack = [root];
  while (stack.length > 0) {
    const dir = stack.pop() as string;
    if (fs.existsSync(path.join(dir, 'realesrgan-ncnn-vulkan.exe')) && fs.existsSync(path.join(dir, 'models'))) {
      return dir;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) stack.push(path.join(dir, entry.name));
    }
  }
  return null;
}

function modelName(dir: string): string {
  const models = path.join(dir, 'models');
  if (fs.existsSync(path.join(models, 'realesrgan-x4plus.param'))) return 'realesrgan-x4plus';
  return 'realesr-animevideov3';
}

/** Restaura la imagen con el ejecutable oficial de Real-ESRGAN. El navegador no puede lanzarlo solo. */
export function restoreImage(input: Buffer, scale: 2 | 4): Promise<Buffer> {
  const dir = engineDir();
  if (!dir) {
    return Promise.reject(new Error('Real-ESRGAN no está en tools/realesrgan.'));
  }
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'lcs-esrgan-'));
  const infile = path.join(work, 'in.png');
  const outfile = path.join(work, 'out.png');
  fs.writeFileSync(infile, input);
  return new Promise((resolve, reject) => {
    const child = spawn(path.join(dir, 'realesrgan-ncnn-vulkan.exe'), [
      '-i', infile,
      '-o', outfile,
      '-s', String(scale),
      '-n', modelName(dir),
      '-f', 'png',
    ], { cwd: dir, windowsHide: true });
    let errorText = '';
    child.stderr.on('data', (chunk) => { errorText += chunk.toString(); });
    child.on('error', (error) => {
      fs.rmSync(work, { recursive: true, force: true });
      reject(error);
    });
    child.on('close', (code) => {
      try {
        if (code !== 0 || !fs.existsSync(outfile)) {
          reject(new Error(errorText.trim() || `Real-ESRGAN terminó con código ${code}`));
          return;
        }
        resolve(fs.readFileSync(outfile));
      } finally {
        fs.rmSync(work, { recursive: true, force: true });
      }
    });
  });
}
