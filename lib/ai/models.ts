// Silence AI SDK warning logging on both server and client (this module is
// imported by both). It stops deprecation noise like the `rawInput` field
// warning on stored output-error tool parts; real stream errors are still
// logged explicitly in app/api/chat/route.ts.
;(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false

import type { PlanId } from "@/lib/billing/plans"

// Vertex model aliases. Native provider IDs are resolved in lib/vertex.ts.
// The first entry is the default model.
export const IMAGE_ASPECT_RATIOS = [
  "1:1",
  "2:3",
  "3:2",
  "3:4",
  "4:3",
  "4:5",
  "5:4",
  "9:16",
  "16:9",
  "1:8",
  "8:1",
  "1:4",
  "4:1",
] as const

export const IMAGE_SIZES = ["512", "1K", "2K", "4K"] as const

export type ImageGenerationOptions = {
  aspectRatio: (typeof IMAGE_ASPECT_RATIOS)[number]
  imageSize: (typeof IMAGE_SIZES)[number]
}

export interface ModelParameters {
  temperature?: number
  topP?: number
  topK?: number
  minP?: number
  frequencyPenalty?: number
  presencePenalty?: number
  maxOutputTokens?: number
}

export type ModelProvider = "google" | "groq" | "openrouter"

export interface ProviderInfo {
  id: ModelProvider
  name: string
  icon: string
  hasNew?: boolean
}

export const PROVIDERS: Record<ModelProvider, ProviderInfo> = {
  google: { id: "google", name: "Google", icon: "google" },
  groq: { id: "groq", name: "Groq", icon: "groq" },
  openrouter: { id: "openrouter", name: "OpenRouter", icon: "openrouter" },
}

export interface Model {
  id: string
  name: string
  description: string
  provider: ModelProvider
  billing: "free" | "paid"
  pro: boolean
  max?: boolean
  requiresAuth: boolean
  freeUnlimited: boolean
  maxOutputTokens: number
  parameters?: ModelParameters
}

export type GatewayModel = Pick<Model, "id" | "name">
export type ModelCallParameters = Pick<
  ModelParameters,
  | "temperature"
  | "topP"
  | "topK"
  | "frequencyPenalty"
  | "presencePenalty"
>

export function getModelCallParameters(
  parameters?: ModelParameters
): ModelCallParameters {
  return {
    temperature: parameters?.temperature,
    topP: parameters?.topP,
    topK: parameters?.topK,
    frequencyPenalty: parameters?.frequencyPenalty,
    presencePenalty: parameters?.presencePenalty,
  }
}

const DEFAULT_MODEL_PARAMETERS: ModelParameters = { temperature: 0.7 }

function defineModel(
  id: string,
  name: string,
  provider: ModelProvider,
  description: string,
  billing: Model["billing"] = id.endsWith("-free") ? "free" : "paid"
): Model {
  return {
    id,
    name,
    description,
    provider,
    billing,
    pro: billing === "paid",
    requiresAuth: true,
    freeUnlimited: false,
    maxOutputTokens: 16384,
    parameters: DEFAULT_MODEL_PARAMETERS,
  }
}

export const MODELS: Model[] = [
  defineModel(
    "openrouter-free",
    "OpenRouter Free Models Router",
    "openrouter",
    "Routes requests to an available free OpenRouter model."
  ),
  defineModel(
    "google-gemini-3.5-flash-lite",
    "Google Gemini 3.5 Flash Lite",
    "google",
    "Google Gemini Flash Lite model."
  ),
  defineModel(
    "google-gemini-3.5-flash",
    "Google Gemini 3.5 Flash",
    "google",
    "Google Gemini Flash model."
  ),
  defineModel(
    "google-gemini-3.1-flash-lite",
    "Google Gemini 3.1 Flash Lite",
    "google",
    "Google Gemini Flash Lite model."
  ),
  defineModel(
    "google-gemini-2.5-flash-lite",
    "Google Gemini 2.5 Flash Lite",
    "google",
    "Google Gemini Flash Lite model."
  ),
  defineModel(
    "google-gemini-4-hydrogen",
    "Google Gemini 4 Hydrogen",
    "google",
    "Google Gemini model."
  ),
  defineModel(
    "google-gemini-4-helium",
    "Google Gemini 4 Helium",
    "google",
    "Google Gemini model."
  ),
  defineModel(
    "google-gemini-4-neon",
    "Google Gemini 4 Neon",
    "google",
    "Google Gemini model."
  ),
  defineModel(
    "groq-gpt-oss-20b",
    "Groq GPT OSS 20B",
    "groq",
    "Open-weight GPT OSS model hosted by Groq."
  ),
  defineModel(
    "groq-gpt-oss-120b",
    "Groq GPT OSS 120B",
    "groq",
    "Open-weight GPT OSS model hosted by Groq."
  ),
  defineModel(
    "groq-qwen3.8-27b",
    "Groq Qwen 3.8 27B",
    "groq",
    "Qwen model hosted by Groq."
  ),
  defineModel(
    "groq-gpt-oss-safeguard-20b",
    "Groq GPT OSS Safeguard 20B",
    "groq",
    "GPT OSS Safeguard model hosted by Groq."
  ),
  defineModel(
    "openrouter-flint-free",
    "OpenRouter Flint 1.1 (Free)",
    "openrouter",
    "Free Flint model routed through OpenRouter."
  ),
  defineModel(
    "openrouter-gemma-4-free",
    "OpenRouter Gemma 4 (Free)",
    "openrouter",
    "Free Gemma model routed through OpenRouter."
  ),
  defineModel(
    "openrouter-nvidia-nano-free",
    "OpenRouter NVIDIA Nemotron Nano (Free)",
    "openrouter",
    "Free NVIDIA Nemotron Nano model routed through OpenRouter."
  ),
  defineModel(
    "openrouter-liquid-free",
    "OpenRouter LiquidAI LFM3 (Free)",
    "openrouter",
    "Free LiquidAI model routed through OpenRouter."
  ),
  defineModel(
    "openrouter-glm-latest-free",
    "OpenRouter GLM Latest (Free)",
    "openrouter",
    "Free GLM model routed through OpenRouter."
  ),
  defineModel(
    "openrouter-nvidia-lightning-free",
    "OpenRouter NVIDIA Nemotron 3.5 Lightning (Free)",
    "openrouter",
    "Free NVIDIA Nemotron Lightning model routed through OpenRouter."
  ),
  defineModel(
    "openrouter-muse-ember-free",
    "OpenRouter Meta Muse Ember 1.1 (Free)",
    "openrouter",
    "Free Meta Muse Ember model routed through OpenRouter."
  ),
  defineModel(
    "vertex-deepseek-v4.1-flash",
    "Vertex DeepSeek V4.1 Flash",
    "openrouter",
    "DeepSeek model routed through OpenRouter."
  ),
  defineModel(
    "vertex-gpt-6-luna",
    "Vertex OpenAI GPT-6 Luna",
    "openrouter",
    "OpenAI model routed through OpenRouter."
  ),
].map((model) => ({
  ...model,
  parameters: { ...DEFAULT_MODEL_PARAMETERS },
}))

export const DEFAULT_MODEL = MODELS[0].id

export const AGENT_MODEL_ID = "google-gemini-3.5-flash"
export const PROJECT_AGENT_MODEL_ID = "openrouter-nvidia-lightning-free"
export const PROJECT_AGENT_MODEL_NAME = "vertexAgent"
export const RESEARCH_SUBAGENT_MODEL_ID = PROJECT_AGENT_MODEL_ID
export const RESEARCH_GEMINI_HELIUM_MODEL_ID = "google-gemini-4-helium"
export const RESEARCH_OPENROUTER_MODEL_ID = "openrouter-free"

export function getModelById(id: string) {
  return MODELS.find((model) => model.id === id)
}

export function resolveChatModelId({
  modelId,
  agentMode,
}: {
  modelId?: string
  agentMode: boolean
  canvasEnabled?: boolean
}) {
  if (agentMode) return AGENT_MODEL_ID
  return modelId ?? DEFAULT_MODEL
}

export function isModelAllowed(id: string) {
  return getModelById(id) !== undefined
}

export function isModelAllowedForPlan(id: string, plan: PlanId) {
  const model = getModelById(id)
  return model !== undefined && (!model.pro || plan !== "free")
}
