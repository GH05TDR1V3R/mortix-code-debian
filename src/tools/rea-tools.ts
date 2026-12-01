import { exec } from 'child_process';
import util from 'util';
import path from 'path';
import fs from 'fs';

const execAsync = util.promisify(exec);

/**
 * Helper para invocar el CLI de REA (Reverse Engineer Anything - morluto/rea) en Linux Debian / Ubuntu
 * Soporta invocación directa de 'rea' (registrado en /usr/local/bin o PATH) y fallback con 'npx -y rea-agents'
 */
async function runReaCommand(args: string[], timeoutMs: number = 60000): Promise<string> {
  const commandArgs = args.map(a => (a.includes(' ') && !a.startsWith('"') ? `"${a}"` : a)).join(' ');
  const primaryCommand = `rea ${commandArgs}`;
  const fallbackCommand = `npx -y rea-agents ${commandArgs}`;

  try {
    const { stdout, stderr } = await execAsync(primaryCommand, {
      timeout: timeoutMs,
      shell: '/bin/bash',
      maxBuffer: 25 * 1024 * 1024,
      env: { ...process.env, FORCE_COLOR: '0' },
    });

    let result = stdout ? stdout.trim() : '';
    if (!result && stderr) {
      result = `[REA stderr]:\n${stderr.trim()}`;
    }
    return result || '(REA finalizó con éxito sin salida de texto)';
  } catch (err: any) {
    try {
      const { stdout, stderr } = await execAsync(fallbackCommand, {
        timeout: timeoutMs,
        shell: '/bin/bash',
        maxBuffer: 25 * 1024 * 1024,
        env: { ...process.env, FORCE_COLOR: '0' },
      });
      let result = stdout ? stdout.trim() : '';
      if (!result && stderr) result = `[REA stderr]:\n${stderr.trim()}`;
      return result || '(REA finalizó con éxito sin salida de texto)';
    } catch (fallbackErr: any) {
      if (err.killed || fallbackErr.killed) {
        return `Error: El análisis de REA excedió el tiempo límite (${timeoutMs}ms).`;
      }
      return `[Error ejecutando REA en Debian]:\n${err.stdout || ''}\n${err.stderr || err.message}`;
    }
  }
}

/**
 * Herramienta: rea_analyze
 * Análisis general de un ejecutable o artefacto con evidencia estática
 */
export async function reaAnalyzeTool(args: { path: string; format?: 'md' | 'json' | 'toon' }): Promise<string> {
  if (!args.path) return 'Error: Debes proporcionar la ruta al archivo o programa a analizar.';
  const resolvedPath = path.resolve(process.cwd(), args.path);
  if (!fs.existsSync(resolvedPath)) {
    return `Error: El archivo "${resolvedPath}" no existe.`;
  }

  const format = args.format || 'md';
  return await runReaCommand(['analyze', resolvedPath, '--format', format]);
}

/**
 * Herramienta: rea_decompile
 * Descompilación de un procedimiento o binario completo a pseudocódigo legible
 */
export async function reaDecompileTool(args: { path: string; procedure?: string; format?: 'md' | 'json' }): Promise<string> {
  if (!args.path) return 'Error: Debes proporcionar la ruta al archivo binario.';
  const resolvedPath = path.resolve(process.cwd(), args.path);
  if (!fs.existsSync(resolvedPath)) {
    return `Error: El archivo "${resolvedPath}" no existe.`;
  }

  const cmdArgs = ['decompile', resolvedPath];
  if (args.procedure) {
    cmdArgs.push(`--procedure=${args.procedure}`);
  }
  const format = args.format || 'md';
  cmdArgs.push('--format', format);

  return await runReaCommand(cmdArgs, 90000);
}

/**
 * Herramienta: rea_inspect_js
 * Análisis estático de aplicaciones Electron (.asar) o árboles de código JavaScript
 */
export async function reaInspectJsTool(args: { path: string; format?: 'md' | 'json' }): Promise<string> {
  if (!args.path) return 'Error: Debes indicar la ruta al paquete ASAR o directorio JavaScript.';
  const resolvedPath = path.resolve(process.cwd(), args.path);
  if (!fs.existsSync(resolvedPath)) {
    return `Error: La ruta "${resolvedPath}" no existe.`;
  }

  const format = args.format || 'md';
  return await runReaCommand(['analyze-javascript-application', resolvedPath, '--format', format], 90000);
}

/**
 * Herramienta: rea_search
 * Búsqueda de cadenas, símbolos o procedimientos dentro del binario
 */
export async function reaSearchTool(args: { path: string; query: string }): Promise<string> {
  if (!args.path || !args.query) {
    return 'Error: Debes proporcionar tanto la ruta del binario como el término de búsqueda.';
  }
  const resolvedPath = path.resolve(process.cwd(), args.path);
  if (!fs.existsSync(resolvedPath)) {
    return `Error: El archivo "${resolvedPath}" no existe.`;
  }

  return await runReaCommand(['search', resolvedPath, args.query, '--format', 'md']);
}

/**
 * Herramienta: rea_cli
 * Pasarela abierta a cualquier subcomando avanzado del CLI oficial de REA
 */
export async function reaCliTool(args: { command: string }): Promise<string> {
  if (!args.command) return 'Error: Debes especificar el subcomando y argumentos de REA.';
  const parts = args.command.trim().split(/\s+/);
  return await runReaCommand(parts, 120000);
}
