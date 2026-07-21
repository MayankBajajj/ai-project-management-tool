import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Sparkles, X, Send } from "lucide-react";
import { sendChatMessage, getChatHistory } from "../../services/api/aiApi";
import { extractErrorMessage } from "../../utils/errorMessage";
import "./AIChatWidget.css";

// Global floating assistant, mounted once in AppLayout so it's available on every
// authenticated page. Grounds itself in the current project automatically (via the
// route's :projectId, if any) — switching projects switches which thread/history is
// shown, since the backend keys AIChatMessage on (user, projectId).
const AIChatWidget = () => {
  const { projectId } = useParams();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setHistoryLoaded(false);
    getChatHistory(projectId)
      .then((res) => setMessages(res.data.messages))
      .catch(() => setMessages([]))
      .finally(() => setHistoryLoaded(true));
  }, [open, projectId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, loading]);

  const handleSend = async (event) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { _id: `local-${Date.now()}`, role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendChatMessage({ message: trimmed, projectId });
      setMessages((prev) => [
        ...prev,
        { _id: `local-${Date.now()}-r`, role: "assistant", content: res.data.reply },
      ]);
    } catch (error) {
      // A 503 with `unavailable: true` means both providers failed — shown as its
      // own distinct bubble (not just a toast) so it stays visible in the thread,
      // per the plan's explicit fallback-failure requirement.
      const isProviderDown = error?.response?.data?.unavailable;
      const text = isProviderDown ? error.response.data.message : extractErrorMessage(error);
      setMessages((prev) => [
        ...prev,
        { _id: `local-${Date.now()}-e`, role: "assistant", content: text, unavailable: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="ai-widget__toggle" onClick={() => setOpen((o) => !o)} aria-label="AI Assistant">
        {open ? <X size={22} /> : <Sparkles size={22} />}
      </button>

      {open && (
        <div className="ai-widget__panel">
          <div className="ai-widget__header">
            <Sparkles size={16} />
            <h3>AI Assistant</h3>
            {projectId && <span className="ai-widget__scope">this project</span>}
          </div>

          <div className="ai-widget__messages">
            {!historyLoaded && <p className="text-muted">Loading…</p>}
            {historyLoaded && messages.length === 0 && (
              <p className="ai-widget__empty">
                Ask me things like &ldquo;what are my tasks&rdquo; or &ldquo;summarize this
                project&rdquo;.
              </p>
            )}
            {messages.map((message) => (
              <div
                key={message._id}
                className={`ai-widget__bubble ai-widget__bubble--${message.role} ${
                  message.unavailable ? "ai-widget__bubble--unavailable" : ""
                }`}
              >
                {message.content}
              </div>
            ))}
            {loading && (
              <div className="ai-widget__bubble ai-widget__bubble--assistant ai-widget__typing">
                Thinking…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form className="ai-widget__composer" onSubmit={handleSend}>
            <input
              className="ai-widget__input"
              placeholder="Ask about your tasks…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="ai-widget__send"
              disabled={loading || !input.trim()}
              aria-label="Send"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AIChatWidget;
