import { exec, spawn, execSync } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';

const execAsync = util.promisify(exec);

export interface RunCommandOptions {
  command: string;
  timeoutMs?: number;
  openTerminal?: boolean;
}

/**
 * Detecta si el sistema dispone de un entorno gráfico X11 o Wayland activo en Linux.
 */
function isGuiAvailable(): boolean {
  if (process.platform !== 'linux') return false;
  if (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) return true;
  return (
    fs.existsSync('/tmp/.X11-unix') ||
    fs.existsSync('/run/user/1000/wayland-0') ||
    fs.existsSync(`/run/user/${process.getuid?.() || 1000}/wayland-0`)
  );
}

/**
 * Detecta el emulador de terminal preferido disponible on Debian or a close derivative.
 */
function getTerminalEmulator(): { bin: string; buildArgs: (scriptPath: string) => string[] } | null {
  const candidates = [
    {
      bin: 'konsole',
      buildArgs: (scriptPath: string) => ['--separate', '-e', '/bin/bash', scriptPath],
    },
    {
      bin: 'x-terminal-emulator',
      buildArgs: (scriptPath: string) => ['-e', `/bin/bash "${scriptPath}"`],
    },
    {
      bin: 'xterm',
      buildArgs: (scriptPath: string) => ['-title', 'MORTIX CODE', '-geometry', '110x32', '-e', '/bin/bash', scriptPath],
    },
    {
      bin: 'qterminal',
      buildArgs: (scriptPath: string) => ['-e', `/bin/bash "${scriptPath}"`],
    },
  ];

  for (const cand of candidates) {
    try {
      const check = execSync(`which ${cand.bin} 2>/dev/null`).toString().trim();
      if (check) return cand;
    } catch {
      // no disponible
    }
  }
  return null;
}

/**
 * Ejecuta un comando abriendo una ventana gráfica de terminal on the local desktop so that
 * el usuario observe la ejecución y salida en vivo, mientras captura la salida para el agente.
 */
async function runInTerminalWindow(command: string, timeoutMs: number): Promise<string> {
  const terminal = getTerminalEmulator();
  if (!terminal) {
    throw new Error('No se encontró ningún emulador de terminal compatible instalado.');
  }

  const tmpId = `mortix_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const scriptPath = path.join(os.tmpdir(), `${tmpId}.sh`);
  const logPath = path.join(os.tmpdir(), `${tmpId}.log`);
  const donePath = path.join(os.tmpdir(), `${tmpId}.done`);

  const escapedCommand = command.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

  const runnerScript = `#!/usr/bin/env bash
export LANG=C.UTF-8
export LC_ALL=C.UTF-8
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$PATH"

clear
echo -e "\\033[1;36m╔════════════════════════════════════════════════════════════════════════════╗\\033[0m"
echo -e "\\033[1;36m║ \\033[1;32m⚡ MORTIX CODE\\033[1;36m — \\033[1;37mRUNNING AN AUTONOMOUS TOOL ON THE LOCAL SYSTEM\\033[1;36m              ║\\033[0m"
echo -e "\\033[1;36m╚════════════════════════════════════════════════════════════════════════════╝\\033[0m"
echo -e "\\033[1;34m[*] Comando ejecutado por el agente:\\033[0m"
echo -e "\\033[1;33m    ${escapedCommand}\\033[0m\\n"
echo -e "\\033[0;36m──[ SALIDA EN TIEMPO REAL ]──────────────────────────────────────────────────\\033[0m\\n"

(
  ${command}
) 2>&1 | tee "${logPath}"
EXIT_CODE=\${PIPESTATUS[0]}

echo -e "\\n\\033[0;36m─────────────────────────────────────────────────────────────────────────────\\033[0m"
if [ $EXIT_CODE -eq 0 ]; then
  echo -e "\\033[1;32m[✔] Herramienta completada exitosamente.\\033[0m"
else
  echo -e "\\033[1;31m[✖] La herramienta finalizó con código de error: $EXIT_CODE\\033[0m"
fi

echo "$EXIT_CODE" > "${donePath}"
echo -e "\\033[0;33m(Cerrando ventana en 2 segundos...)\\033[0m"
sleep 2
exit $EXIT_CODE
`;

  await fs.promises.writeFile(scriptPath, runnerScript, { mode: 0o755 });

  return new Promise((resolve) => {
    const env = {
      ...process.env,
      DISPLAY: process.env.DISPLAY || ':0',
      WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || 'wayland-0',
      XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR || '/run/user/1000',
    };

    const terminalArgs = terminal.buildArgs(scriptPath);
    const proc = spawn(terminal.bin, terminalArgs, {
      env,
      detached: true,
      stdio: 'ignore',
    });

    proc.unref();

    let isDone = false;
    let timer: NodeJS.Timeout | null = null;
    let pollInterval: NodeJS.Timeout | null = null;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      if (pollInterval) clearInterval(pollInterval);
      try { if (fs.existsSync(scriptPath)) fs.unlinkSync(scriptPath); } catch {}
      try { if (fs.existsSync(donePath)) fs.unlinkSync(donePath); } catch {}
    };

    timer = setTimeout(() => {
      if (isDone) return;
      isDone = true;
      cleanup();
      try { proc.kill(); } catch {}
      let partial = '';
      try {
        if (fs.existsSync(logPath)) {
          partial = fs.readFileSync(logPath, 'utf8');
          fs.unlinkSync(logPath);
        }
      } catch {}
      resolve(`[Límite de tiempo alcanzado (${timeoutMs}ms)]\n${partial}`);
    }, timeoutMs);

    pollInterval = setInterval(async () => {
      if (isDone) return;
      if (fs.existsSync(donePath)) {
        isDone = true;
        cleanup();
        let output = '';
        try {
          if (fs.existsSync(logPath)) {
            output = await fs.promises.readFile(logPath, 'utf8');
            await fs.promises.unlink(logPath);
          }
        } catch (e: any) {
          output = `(Error leyendo salida: ${e.message})`;
        }
        resolve(output.trim() || '(El comando finalizó exitosamente sin salida de texto)');
      }
    }, 250);

    proc.on('error', (err) => {
      if (isDone) return;
      isDone = true;
      cleanup();
      resolve(`Error al iniciar terminal gráfica (${terminal.bin}): ${err.message}`);
    });
  });
}

export async function runCommandTool(args: RunCommandOptions): Promise<string> {
  const timeout = args.timeoutMs || 60000;
  const isLinux = process.platform === 'linux';
  const isWin = process.platform === 'win32';

  const hasGui = isGuiAvailable();
  const shouldOpenTerminal = args.openTerminal !== undefined ? args.openTerminal : (isLinux && hasGui);

  if (shouldOpenTerminal && isLinux) {
    try {
      return await runInTerminalWindow(args.command, timeout);
    } catch (err: any) {
      console.warn(`[Aviso: No se pudo abrir ventana gráfica de terminal: ${err.message}. Ejecutando en segundo plano...]`);
    }
  }

  try {
    const shell = isWin ? 'powershell.exe' : '/bin/bash';

    const { stdout, stderr } = await execAsync(args.command, {
      timeout,
      shell,
      maxBuffer: 25 * 1024 * 1024,
      env: {
        ...process.env,
        PATH: process.env.PATH ? `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:${process.env.PATH}` : '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
        DISPLAY: process.env.DISPLAY || ':0',
        WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || 'wayland-0',
        XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR || '/run/user/1000',
      },
    });

    let output = '';
    if (stdout) output += stdout;
    if (stderr) output += `\n[STDERR]\n${stderr}`;

    return output.trim() || '(El comando finalizó exitosamente sin salida de texto)';
  } catch (error: any) {
    if (error.killed) {
      return `Error: El comando superó el límite de tiempo (${timeout}ms) y fue terminado.`;
    }
    return `Error ejecutando comando (código ${error.code}):\n${error.stdout || ''}\n${error.stderr || error.message}`;
  }
}