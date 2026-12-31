import { raindrop } from "@raindrop-ai/ai-sdk";
import { registerTelemetry } from "ai";

const globalForRaindrop = globalThis as typeof globalThis & {
  raindropTelemetry?: ReturnType<typeof raindrop>;
};

function register() {
  const telemetry = raindrop({
    writeKey: process.env.RAINDROP_WRITE_KEY,
    projectId: process.env.RAINDROP_PROJECT_ID,
  });
  registerTelemetry(telemetry);
  return telemetry;
}

export const telemetry = (globalForRaindrop.raindropTelemetry ??= register());
