#!/usr/bin/env node

import readline from 'readline';
import chalk from 'chalk';
import { Command } from 'commander';
import { TerminalUI } from './ui/terminal.js';
import { ProviderRouter } from './llm/provider-router.js';
import { AgentLoop } from './agent/loop.js';
import { getAvailableProviders } from './config.js';
import { SkillManager } from './skills/skill-manager.js';
import { MortixWebServer } from './web/server.js';

// Prevenir que cualquier excepciÃ³n no capturada cierre la terminal abruptamente
process.on('uncaughtException', (err) => {
  console.error(chalk.red.bold('\n[Error Inesperado Capturado]:'), err.message || err);
});

process.on('unhandledRejection', (reason: any) => {
  console.error(chalk.red.bold('\n[Promesa Rechazada Capturada]:'), reason?.message || reason);
});

const ui = new TerminalUI();
const program = new Command();
const skillManager = new SkillManager();

program
  .name('mortix')
  .description('Mortix Code: Agente autÃ³nomo de programaciÃ³n sin filtros morales impulsado por modelos gratuitos en la nube.')
  .version('0.2.0')
  .argument('[prompt...]', 'Objetivo o tarea a ejecutar directamente')
  .action(async (promptParts: string[]) => {
    ui.showBanner();

    // Cargar habilidades (Skills) dinÃ¡micas
    await skillManager.loadSkills();
    const skillsList = skillManager.getAllSkills();

    const activeProviders = getAvailableProviders();
    if (activeProviders.length === 0) {
      ui.logError('No se encontrÃ³ ninguna API Key configurada.');
      console.log(chalk.yellow('\nPara comenzar, aÃ±ade al menos una clave en el archivo .env:'));
      console.log(chalk.cyan('  - OPENROUTER_API_KEY (Recomendada, gratis: https://openrouter.ai/settings/keys)'));
      console.log(chalk.cyan('  - OLLAMA_API_KEY (Ollama Cloud, gratis: https://ollama.com)'));
      console.log(chalk.cyan('  - GROQ_API_KEY (UltrarrÃ¡pida, gratis: https://console.groq.com/keys)'));
      return;
    }

    console.log(chalk.green(`âœ” Proveedores activos detectados: ${chalk.bold(activeProviders.join(', '))}`));
    console.log(chalk.magenta(`âœ” Habilidades de seguridad activas: ${chalk.bold(skillsList.length)} skills cargadas`));
    console.log(chalk.dim(`Directorio de trabajo actual: ${process.cwd()}\n`));

    const router = new ProviderRouter();
    const agent = new AgentLoop(router, ui, skillManager);

    // Iniciar Dashboard Web Tron Legacy & Claude Code
    try {
      const webServer = new MortixWebServer(agent, router, skillManager);
      const webUrls = await webServer.start();
      console.log(chalk.bold.cyan('â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—'));
      console.log(chalk.bold.cyan('â•‘  ') + chalk.bold.white('âš¡ MORTIX CODE â€” DASHBOARD WEB TRON LEGACY & CLAUDE CODE') + chalk.bold.cyan('                 â•‘'));
      console.log(chalk.bold.cyan('â• â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•£'));
      console.log(chalk.bold.cyan('â•‘  ') + chalk.dim('Acceso Local:    ') + chalk.bold.underline.green(webUrls.localUrl.padEnd(54)) + chalk.bold.cyan('â•‘'));
      console.log(chalk.bold.cyan('â•‘  ') + chalk.dim('Acceso Red LAN:  ') + chalk.bold.underline.yellow(webUrls.lanUrl.padEnd(54)) + chalk.bold.cyan('â•‘'));
      console.log(chalk.bold.cyan('â•‘  ') + chalk.dim('CaracterÃ­sticas: ') + chalk.white('Adjuntar archivos | Selector Modelos | Motor REA') + chalk.bold.cyan('     â•‘'));
      console.log(chalk.bold.cyan('â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•\n'));

      // Abrir navegador automÃ¡ticamente si estÃ¡ disponible
      if (process.platform === 'linux' && !process.env.NO_BROWSER) {
        import('child_process').then(({ exec }) => {
          exec(`xdg-open ${webUrls.localUrl} 2>/dev/null || true`);
        });
      } else if (process.platform === 'win32' && !process.env.NO_BROWSER) {
        import('child_process').then(({ exec }) => {
          exec(`start ${webUrls.localUrl}`);
        });
      }
    } catch (e: any) {
      console.warn(chalk.dim(`[Web Dashboard no iniciado: ${e.message}]`));
    }

    // Si el usuario pasÃ³ un prompt directo como argumento de CLI
    if (promptParts && promptParts.length > 0) {
      const task = promptParts.join(' ');
      console.log(chalk.bold.magenta(`\n[Tarea Directa] > `) + task + '\n');
      try {
        await agent.runTask(task);
      } catch (err: any) {
        ui.logError(err.message || String(err));
      }
      process.exit(0);
    }

    // Modo interactivo (REPL) estilo Claude Code
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: chalk.bold.cyan('mortix â¯ '),
    });

    console.log(chalk.dim('Escribe tu tarea tÃ©cnica, "skills" para ver habilidades, "exit" para salir.\n'));
    rl.prompt();

    rl.on('line', async (line) => {
      const trimmed = line.trim();

      if (!trimmed) {
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
        console.log(chalk.dim('\nHasta la prÃ³xima.'));
        rl.close();
        process.exit(0);
      }

      if (trimmed.toLowerCase() === 'skills') {
        console.log(chalk.bold.magenta('\nðŸ“š HABILIDADES (SKILLS) DISPONIBLES EN MORTIX CODE:\n'));
        const skills = skillManager.getAllSkills();
        for (const s of skills) {
          const categoryTag = chalk.dim(`[${s.category}]`);
          console.log(`  âš¡ ${chalk.bold.cyan(s.name)} ${categoryTag}`);
          console.log(`     ${chalk.dim(s.description)}\n`);
        }
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'reset') {
        agent.reset();
        ui.logInfo('Contexto de conversaciÃ³n reiniciado.');
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'clear') {
        console.clear();
        ui.showBanner();
        rl.prompt();
        return;
      }

      // Pausar readline mientras el agente piensa y transmite
      rl.pause();

      try {
        await agent.runTask(trimmed);
      } catch (err: any) {
        ui.logError(err.message || String(err));
      }

      console.log('');
      rl.resume();
      rl.prompt();
    });

    rl.on('close', () => {
      console.log(chalk.dim('\nSesiÃ³n finalizada.'));
    });
  });

program.parse(process.argv);
