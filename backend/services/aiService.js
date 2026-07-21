const OpenAI = require("openai");
const AIProviderError = require("../utils/AIProviderError");

// The ONE place that knows how to talk to an LLM provider. Every AI feature
// (chatbot now; task-description generator and cross-project priorities later)
// calls chatComplete() and never touches a provider SDK directly — swapping or
// reordering providers means editing this file only.
//
// Both Groq and OpenRouter speak the OpenAI Chat Completions API shape, so the
// official `openai` SDK works against either just by overriding `baseURL` — no
// provider-specific SDKs needed.
const groqClient = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
  timeout: 20_000,
});

const openrouterClient = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
  timeout: 20_000,
});

const attempt = async (client, model, messages, jsonMode) => {
  if (!model) throw new Error("No model configured for this provider");
  const response = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.4,
    ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
  });
  const content = response.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from provider");
  return content;
};

// { systemPrompt, messages: [{role, content}, ...], jsonMode? } -> string
// Tries Groq first (faster), falls back to OpenRouter's free tier on any failure
// (auth, rate limit, timeout, empty response). Throws AIProviderError only if BOTH
// fail, so callers can show a distinct "AI is unavailable" state.
const chatComplete = async ({ systemPrompt, messages, jsonMode = false }) => {
  const fullMessages = [{ role: "system", content: systemPrompt }, ...messages];
  const causes = [];

  try {
    return await attempt(groqClient, process.env.GROQ_MODEL, fullMessages, jsonMode);
  } catch (error) {
    causes.push({ provider: "groq", message: error.message });
  }

  try {
    return await attempt(openrouterClient, process.env.OPENROUTER_MODEL, fullMessages, jsonMode);
  } catch (error) {
    causes.push({ provider: "openrouter", message: error.message });
  }

  throw new AIProviderError("Both Groq and OpenRouter are unavailable right now", causes);
};

module.exports = { chatComplete };
