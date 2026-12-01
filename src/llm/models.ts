export interface ModelDefinition {
  id: string;
  name: string;
  provider: 'openrouter' | 'ollama' | 'mistral' | 'groq' | 'sambanova' | 'huggingface';
  role: 'planner' | 'coder' | 'fast';
  contextWindow: number;
  supportsTools: boolean;
  isUncensored: boolean;
  isFree: boolean;
  description: string;
}

export const FREE_MODELS: ModelDefinition[] = [
  // ============================================================
  // --- LOCAL DOLPHIN MODEL (OLLAMA ON YOUR MACHINE) ---
  // ============================================================
  {
    id: 'dolphin-llama3:8b',
    name: 'Dolphin Llama 3 8B (Ollama Local - Sin Restricciones)',
    provider: 'ollama',
    role: 'coder',
    contextWindow: 8192,
    supportsTools: false,
    isUncensored: true,
    isFree: true,
    description: 'Local model running on (your machine) through Ollama.'
  },
  {
    id: 'dolphin-mistral',
    name: 'Dolphin Mistral (Ollama Local - Sin Restricciones)',
    provider: 'ollama',
    role: 'coder',
    contextWindow: 8192,
    supportsTools: false,
    isUncensored: true,
    isFree: true,
    description: 'Modelo Dolphin alternativo sin censura para Ollama local.'
  },

  // ============================================================
  // --- MODELOS GRATUITOS OLLAMA CLOUD / FALLBACK ---
  // ============================================================
  {
    id: 'gemma4:31b',
    name: 'Gemma 4 31B (Ollama Cloud)',
    provider: 'ollama',
    role: 'coder',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Generación de código y soporte nativo de llamadas a herramientas (Google).'
  },
  {
    id: 'beam',
    name: 'Beam Reasoning 1M Context (Ollama Cloud)',
    provider: 'ollama',
    role: 'planner',
    contextWindow: 1048576,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Razonamiento profundo con ventana colosal de 1 MILLÓN de tokens.'
  },
  {
    id: 'gpt-oss:120b',
    name: 'GPT-OSS 120B (Ollama Cloud)',
    provider: 'ollama',
    role: 'coder',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo masivo de 120B parámetros de código abierto para lógica y código general.'
  },
  {
    id: 'nemotron-3-ultra',
    name: 'NVIDIA Nemotron 3 Ultra (Ollama Cloud)',
    provider: 'ollama',
    role: 'planner',
    contextWindow: 131072,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo insignia de NVIDIA para planificación y arquitectura con 128k de contexto.'
  },
  {
    id: 'nemotron-3-super',
    name: 'NVIDIA Nemotron 3 Super (Ollama Cloud)',
    provider: 'ollama',
    role: 'planner',
    contextWindow: 131072,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Super modelo de razonamiento y análisis técnico de NVIDIA.'
  },
  {
    id: 'minimax-m3.1-flash',
    name: 'MiniMax M3.1 Flash (Ollama Cloud)',
    provider: 'ollama',
    role: 'fast',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Inferencia flash ultrarrápida para consultas inmediatas.'
  },
  {
    id: 'nemotron-3-nano:30b',
    name: 'NVIDIA Nemotron 3 Nano 30B (Ollama Cloud)',
    provider: 'ollama',
    role: 'fast',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo compacto y ágil para resúmenes de código e inspección.'
  },
  {
    id: 'gpt-oss:20b',
    name: 'GPT-OSS 20B (Ollama Cloud)',
    provider: 'ollama',
    role: 'fast',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Versión ágil de 20B parámetros para respuestas rápidas.'
  },

  // ============================================================
  // --- MODELOS DE MISTRAL AI (OPENROUTER & MISTRAL PLATFORM) ---
  // ============================================================
  {
    id: 'mistralai/mistral-nemo',
    name: 'Mistral NeMo 12B (OpenRouter / Mistral)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 128000,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo de 128k de contexto desarrollado por Mistral AI y NVIDIA. Prácticamente gratuito y sin censura.'
  },
  {
    id: 'mistralai/mistral-small-24b-instruct-2501',
    name: 'Mistral Small 24B Instruct (OpenRouter)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'El modelo estrella de código y lógica de Mistral AI con razonamiento preciso.'
  },

  // ============================================================
  // --- MODELOS PRINCIPALES DE OPENROUTER (DEEPSEEK Y QWEN) ---
  // ============================================================
  {
    id: 'deepseek/deepseek-chat',
    name: 'DeepSeek V3 (OpenRouter)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo insignia DeepSeek V3, soporte de herramientas de élite y sin negativas.'
  },
  {
    id: 'deepseek/deepseek-r1-0528',
    name: 'DeepSeek R1 Reasoning (OpenRouter)',
    provider: 'openrouter',
    role: 'planner',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Motor de razonamiento profundo paso a paso (CoT) para arquitectura compleja.'
  },
  {
    id: 'qwen/qwen-2.5-coder-32b-instruct',
    name: 'Qwen 2.5 Coder 32B (OpenRouter)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 32768,
    supportsTools: false,
    isUncensored: true,
    isFree: true,
    description: 'Generador de código sin filtros de alineación artificial.'
  },
  {
    id: 'openrouter/free',
    name: 'OpenRouter Free Router (Fallback)',
    provider: 'openrouter',
    role: 'fast',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Fallback a coste cero con enrutamiento inteligente.'
  }
];
