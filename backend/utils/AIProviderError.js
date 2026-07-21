// Thrown by aiService.chatComplete only when every configured provider has failed,
// so callers can distinguish "the AI is genuinely unavailable" (show a clear,
// distinct message) from any other kind of error.
class AIProviderError extends Error {
  constructor(message, causes = []) {
    super(message);
    this.name = "AIProviderError";
    this.causes = causes; // the underlying errors from each provider attempt
  }
}

module.exports = AIProviderError;
