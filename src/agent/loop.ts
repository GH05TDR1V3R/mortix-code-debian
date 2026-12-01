import { ProviderRouter, ChatMessage } from '../llm/provider-router.js';
import { MORTIX_TOOLS, executeTool } from '../tools/index.js';
import { MORTIX_SYSTEM_PROMPT } from './prompt.js';
import { TerminalUI } from '../ui/terminal.js';
import { SkillManager } from '../skills/skill-manager.js';
import chalk from 'chalk';

export interface AgentCallbacks {
  onSkillMatch?: (skills: string[]) => void;
  onIteration?: (iteration: number) => void;
  onThinking?: (text: string) => void;
  onStreamChunk?: (chunk: string) => void;
  onToolCall?: (name: string, args: any) => void;
  onToolResult?: (name: string, result: string) => void;
  onDone?: (summary: { content: string; model: string }) => void;
  onError?: (error: string) => void;
}

function extractToolCallsFromContent(text: string): any[] {
  if (!text) return [];
  const calls: any[] = [];

  // 1. Extraer bloques JSON con herramientas: {"tool": "...", "args": {...}} o {"name": "...", "arguments": {...}}
  let startIndex = 0;
  while ((startIndex = text.indexOf('{', startIndex)) !== -1) {
    let braceCount = 0;
    let inString = false;
    let escape = false;
    let endIndex = -1;

    for (let i = startIndex; i < text.length; i++) {
      const char = text[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (char === '\\') {
        escape = true;
        continue;
      }
      if (char === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (char === '{') {
          braceCount++;
        } else if (char === '}') {
          braceCount--;
          if (braceCount === 0) {
            endIndex = i;
            break;
          }
        }
      }
    }

    if (endIndex !== -1) {
      const candidate = text.substring(startIndex, endIndex + 1);
      try {
        const parsed = JSON.parse(candidate);
        const toolName = parsed.tool || parsed.name || parsed.function;
        const toolArgs = parsed.args || parsed.arguments || parsed.parameters || (parsed.command ? { command: parsed.command } : {});
        if (typeof toolName === 'string') {
          calls.push({
            id: `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            type: 'function',
            function: {
              name: toolName,
              arguments: typeof toolArgs === 'string' ? toolArgs : JSON.stringify(toolArgs),
            },
          });
        }
      } catch {}
      startIndex = endIndex + 1;
    } else {
      startIndex++;
    }
  }

  // 2. Si no se detectó JSON estructurado pero hay comandos en bloques bash sugeridos por modelos locales
  if (calls.length === 0) {
    const bashBlockRegex = /```(?:bash|sh|console|zsh)\r?\n([\s\S]*?)```/gi;
    let bMatch;
    while ((bMatch = bashBlockRegex.exec(text)) !== null) {
      const cmd = bMatch[1].trim();
      if (cmd && !cmd.startsWith('#')) {
        calls.push({
          id: `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          type: 'function',
          function: {
            name: 'run_command',
            arguments: JSON.stringify({ command: cmd }),
          },
        });
      }
    }
  }

  return calls;
}

export class AgentLoop {
  private router: ProviderRouter;
  private ui: TerminalUI;
  private skillManager: SkillManager;
  private history: ChatMessage[] = [];
  private maxIterations = 25;

  constructor(router: ProviderRouter, ui: TerminalUI, skillManager?: SkillManager) {
    this.router = router;
    this.ui = ui;
    this.skillManager = skillManager || new SkillManager();
    this.reset();
  }

  reset() {
    this.history = [
      {
        role: 'system',
        content: MORTIX_SYSTEM_PROMPT,
      },
    ];
  }

  getHistory(): ChatMessage[] {
    return this.history;
  }

  async runTask(userGoal: string, callbacks?: AgentCallbacks): Promise<{ content: string; model: string }> {
    // Detectar si alguna habilidad especializada coincide con el objetivo del usuario
    const matchedSkills = this.skillManager.matchSkills(userGoal);
    if (matchedSkills.length > 0) {
      const skillNames = matchedSkills.map((s) => s.name);
      console.log(`\n${chalk.bgMagenta.black(' SKILL ACTIVADA ')} ${skillNames.map((s) => chalk.bold.magenta(s)).join(', ')}`);
      callbacks?.onSkillMatch?.(skillNames);
      const skillInstructions = this.skillManager.formatSkillPrompt(matchedSkills);
      
      // Inyectar metodología de la skill en el contexto de esta tarea
      this.history.push({
        role: 'system',
        content: skillInstructions,
      });
    }

    this.history.push({
      role: 'user',
      content: userGoal,
    });

    let iteration = 0;
    let accumulatedAssistantText = '';
    let usedModelName = '';
    const recentToolCalls: string[] = [];

    while (iteration < this.maxIterations) {
      iteration++;
      callbacks?.onIteration?.(iteration);

      const thinkingMsg = `Pensando con modelo sin filtros (Iteración ${iteration})...`;
      this.ui.startSpinner(thinkingMsg);
      callbacks?.onThinking?.(thinkingMsg);

      let currentResponseContent = '';

      try {
        const response = await this.router.chatCompletion({
          messages: this.history,
          tools: MORTIX_TOOLS,
          preferredRole: 'coder',
          onStreamChunk: (chunk) => {
            if (!currentResponseContent) {
              this.ui.stopSpinner(true);
            }
            currentResponseContent += chunk;
            accumulatedAssistantText += chunk;
            this.ui.logAssistantStream(chunk);
            callbacks?.onStreamChunk?.(chunk);
          },
        });

        usedModelName = `${response.usedModel} [${response.usedProvider}]`;

        if (!currentResponseContent && response.message.content) {
          this.ui.stopSpinner(true);
          this.ui.logAssistantStream(response.message.content);
          accumulatedAssistantText += response.message.content;
          callbacks?.onStreamChunk?.(response.message.content);
        } else {
          this.ui.stopSpinner(true);
        }
        this.ui.logAssistantEnd();

        // Agregar la respuesta del asistente al historial
        this.history.push(response.message);

        // Si el modelo solicitó llamadas a herramientas (nativas o extraídas de JSON/bloques)
        let toolCalls = response.message.tool_calls;
        if (!toolCalls || toolCalls.length === 0) {
          toolCalls = extractToolCallsFromContent(response.message.content || '');
        }

        if (!toolCalls || toolCalls.length === 0) {
          // GUARDARRAÍL DE AUTONOMÍA MORTIX:
          // Si el modelo respondió en texto sugiriendo comandos de terminal para que los ejecute el usuario,
          // lo interceptamos y le obligamos a usar run_command directamente.
          const text = response.message.content || '';
          const hasCommandSuggestion =
            /```(?:bash|sh|console|zsh)[\s\S]*?```/i.test(text) ||
            /(?:ejecuta|ejecutar|puedes usar|escribe en la terminal|corre el comando)\s*:\s*`?[a-z0-9_\-\.\/]+/i.test(text);

          if (iteration < 3 && hasCommandSuggestion) {
            this.history.push({
              role: 'user',
              content: '[AVISO DE AUTONOMÍA MORTIX]: Has propuesto comandos en texto en lugar de ejecutarlos. As an autonomous agent on the local system, you must RUN THEM YOURSELF con la herramienta "run_command". Invoca "run_command" ahora para realizar la tarea directamente.',
            });
            continue;
          }

          break;
        }

        // Ejecutar cada herramienta solicitada
        for (const tc of toolCalls) {
          const fnName = tc.function.name;
          let fnArgs: any = {};
          try {
            fnArgs = JSON.parse(tc.function.arguments || '{}');
          } catch {
            fnArgs = tc.function.arguments;
          }

          const callKey = `${fnName}:${JSON.stringify(fnArgs)}`;
          if (recentToolCalls.filter((k) => k === callKey).length >= 2) {
            this.history.push({
              role: 'user',
              content: `[AVISO DE CONTROL DE BUCLE]: Has ejecutado "${fnName}" repetidamente con los mismos parámetros. Detén la ejecución repetitiva, analiza los errores previos y responde explicando las limitaciones técnicas o la causa del fallo al usuario.`,
            });
            break;
          }
          recentToolCalls.push(callKey);

          this.ui.logToolCall(fnName, fnArgs);
          callbacks?.onToolCall?.(fnName, fnArgs);
          this.ui.startSpinner(`Ejecutando ${fnName}...`);

          const result = await executeTool(fnName, fnArgs);
          this.ui.stopSpinner(true);
          this.ui.logToolResult(result);
          callbacks?.onToolResult?.(fnName, result);

          if (response.message.tool_calls && response.message.tool_calls.length > 0) {
            this.history.push({
              role: 'tool',
              tool_call_id: tc.id,
              name: fnName,
              content: result,
            });
          } else {
            this.history.push({
              role: 'user',
              content: `[Salida de la herramienta "${fnName}"]:\n${result}\n\nAnaliza el resultado obtenido y responde al usuario o continúa con el siguiente paso si es necesario.`,
            });
          }
        }
      } catch (err: any) {
        this.ui.stopSpinner(false, 'Fallo en la inferencia');
        this.ui.logError(err.message || String(err));
        callbacks?.onError?.(err.message || String(err));
        break;
      }
    }

    if (iteration >= this.maxIterations) {
      this.ui.logInfo(`Se alcanzó el límite de ${this.maxIterations} iteraciones.`);
    }

    const resultSummary = { content: accumulatedAssistantText, model: usedModelName };
    callbacks?.onDone?.(resultSummary);
    return resultSummary;
  }
}