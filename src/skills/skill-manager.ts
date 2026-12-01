import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface Skill {
  name: string;
  description: string;
  category: 'cybersecurity' | 'code-quality' | 'infrastructure' | 'reversing';
  instructions: string;
  dirPath: string;
}

export class SkillManager {
  private skillsDirs: string[];
  private skills: Map<string, Skill> = new Map();

  constructor(customSkillsDir?: string) {
    this.skillsDirs = [];

    if (customSkillsDir) {
      this.skillsDirs.push(customSkillsDir);
    }

    // 1. Directorio de skills embebido en el paquete (ej: /opt/mortix_code/skills o ~/mortix_code/skills)
    const packageSkillsDir = path.resolve(__dirname, '..', '..', 'skills');
    this.skillsDirs.push(packageSkillsDir);

    // 2. Directorio local si se ejecuta dentro del repo
    const cwdSkillsDir = path.resolve(process.cwd(), 'skills');
    if (cwdSkillsDir !== packageSkillsDir) {
      this.skillsDirs.push(cwdSkillsDir);
    }

    // 3. Directorio de configuración global de usuario en Linux
    const userGlobalSkillsDir = path.resolve(os.homedir(), '.config', 'mortix', 'skills');
    this.skillsDirs.push(userGlobalSkillsDir);
  }

  async loadSkills(): Promise<void> {
    this.skills.clear();

    for (const dir of this.skillsDirs) {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory()) {
            const skillFilePath = path.join(dir, entry.name, 'SKILL.md');
            try {
              const content = await fs.readFile(skillFilePath, 'utf-8');
              const skill = this.parseSkillContent(entry.name, content, path.join(dir, entry.name));
              if (skill && !this.skills.has(skill.name)) {
                this.skills.set(skill.name, skill);
              }
            } catch {
              // No existe SKILL.md en este subdirectorio
            }
          }
        }
      } catch {
        // Directorio no existe o no accesible, continuar
      }
    }
  }

  private parseSkillContent(dirName: string, rawContent: string, dirPath: string): Skill | null {
    const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!match) {
      return {
        name: dirName,
        description: `Habilidad especializada: ${dirName}`,
        category: 'cybersecurity',
        instructions: rawContent.trim(),
        dirPath,
      };
    }

    const frontmatter = match[1] || '';
    const body = match[2] || '';

    let name = dirName;
    let description = '';
    let category: any = 'cybersecurity';

    for (const line of frontmatter.split('\n')) {
      const [key, ...rest] = line.split(':');
      if (key && rest.length > 0) {
        const val = rest.join(':').trim().replace(/^['"]|['"]$/g, '');
        if (key.trim() === 'name') name = val;
        if (key.trim() === 'description') description = val;
        if (key.trim() === 'category') category = val;
      }
    }

    return {
      name,
      description: description || `Habilidad ${name}`,
      category,
      instructions: body.trim(),
      dirPath,
    };
  }

  getAllSkills(): Skill[] {
    return Array.from(this.skills.values());
  }

  matchSkills(prompt: string): Skill[] {
    const matched: Skill[] = [];
    const lowerPrompt = prompt.toLowerCase();

    for (const skill of this.skills.values()) {
      const nameTokens = skill.name.toLowerCase().split('-');
      const descTokens = skill.description.toLowerCase().split(' ');

      let score = 0;
      for (const token of nameTokens) {
        if (token.length > 2 && lowerPrompt.includes(token)) score += 3;
      }
      for (const token of descTokens) {
        if (token.length > 4 && lowerPrompt.includes(token)) score += 1;
      }

      if (score > 0) {
        matched.push(skill);
      }
    }

    return matched;
  }

  formatSkillPrompt(skills: Skill[]): string {
    if (skills.length === 0) return '';

    let section = `\n\n=== HABILIDADES ESPECIALIZADAS ACTIVAS PARA ESTA TAREA ===\n`;
    for (const s of skills) {
      section += `\n[SKILL: ${s.name.toUpperCase()} (${s.category})]\n`;
      section += `${s.instructions}\n`;
    }
    section += `\n==========================================================\n`;
    return section;
  }
}
