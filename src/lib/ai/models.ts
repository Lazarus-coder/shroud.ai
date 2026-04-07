import "server-only";

import type { LanguageModel } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";

import { getServerEnv } from "@/lib/env";

type ModelRole = "planner" | "writer" | "structured";

function getModelId(role: ModelRole) {
  const env = getServerEnv();

  if (role === "planner") {
    return env.AI_PLANNER_MODEL;
  }

  if (role === "writer") {
    return env.AI_WRITER_MODEL;
  }

  return env.AI_STRUCTURED_MODEL;
}

function stripProviderPrefix(modelId: string, provider: "openai" | "anthropic") {
  const [prefix, ...rest] = modelId.split("/");
  if (rest.length > 0 && prefix === provider) {
    return rest.join("/");
  }

  return modelId;
}

export function resolveLanguageModel(role: ModelRole): {
  model: LanguageModel;
  modelName: string;
} {
  const env = getServerEnv();
  const modelId = getModelId(role);

  if (env.AI_PROVIDER === "openai" && env.OPENAI_API_KEY) {
    return {
      model: openai(stripProviderPrefix(modelId, "openai")),
      modelName: stripProviderPrefix(modelId, "openai"),
    };
  }

  if (env.AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    return {
      model: anthropic(stripProviderPrefix(modelId, "anthropic")),
      modelName: stripProviderPrefix(modelId, "anthropic"),
    };
  }

  return {
    model: modelId,
    modelName: modelId,
  };
}
