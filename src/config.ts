import dotenv from 'dotenv';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env, in order:
// 1. Current working directory
// 2. Project root (for example /opt/mortix-code or /path/to/project)
// 3. User config: (your home directory)/.config/mortix/.env or (your home directory)/.mortix/.env
const localEnvPath = path.resolve(process.cwd(), '.env');
const projectRootEnvPath = path.resolve(__dirname, '..', '..', '.env');
const userConfigEnvPath = path.resolve(os.homedir(), '.config', 'mortix', '.env');
const userHomeEnvPath = path.resolve(os.homedir(), '.mortix', '.env');

if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
} else if (fs.existsSync(projectRootEnvPath)) {
  dotenv.config({ path: projectRootEnvPath });
} else if (fs.existsSync(userConfigEnvPath)) {
  dotenv.config({ path: userConfigEnvPath });
} else if (fs.existsSync(userHomeEnvPath)) {
  dotenv.config({ path: userHomeEnvPath });
} else {
  dotenv.config();
}

export interface MortixConfig {
  openrouterApiKey?: string;
  ollamaApiKey?: string;
  ollamaBaseUrl?: string;
  groqApiKey?: string;
  sambanovaApiKey?: string;
  hfToken?: string;
  defaultProvider: 'auto' | 'openrouter' | 'ollama' | 'groq' | 'sambanova';
  defaultCoderModel: string;
  defaultPlannerModel: string;
  temperature: number;
  workspaceDir: string;
}

export const config: MortixConfig = {
  openrouterApiKey: process.env.OPENROUTER_API_KEY,
  ollamaApiKey: process.env.OLLAMA_API_KEY || 'ollama', // conventional local placeholder, not a cloud credential
  ollamaBaseUrl: process.env.OLLAMA_URL || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/v1',
  groqApiKey: process.env.GROQ_API_KEY,
  sambanovaApiKey: process.env.SAMBANOVA_API_KEY,
  hfToken: process.env.HF_TOKEN,
  defaultProvider: (process.env.MORTIX_DEFAULT_PROVIDER as any) || 'ollama',
  defaultCoderModel: process.env.MORTIX_DEFAULT_CODER_MODEL || 'dolphin-llama3:8b',
  defaultPlannerModel: process.env.MORTIX_DEFAULT_PLANNER_MODEL || 'dolphin-llama3:8b',
  temperature: parseFloat(process.env.MORTIX_TEMPERATURE || '0.2'),
  workspaceDir: process.env.MORTIX_WORKSPACE || process.cwd(),
};

export function getAvailableProviders(): string[] {
  const providers: string[] = [];
  if (config.openrouterApiKey) providers.push('openrouter');
  if (config.ollamaApiKey || config.ollamaBaseUrl) providers.push('ollama');
  if (config.groqApiKey) providers.push('groq');
  if (config.sambanovaApiKey) providers.push('sambanova');
  if (config.hfToken) providers.push('huggingface');
  return providers;
}
