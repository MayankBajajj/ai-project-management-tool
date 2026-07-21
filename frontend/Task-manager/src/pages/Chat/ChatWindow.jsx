import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { Send, Paperclip, Smile, Hash, Users, Circle, ArrowLeft } from "lucide-react";
import Avatar from "../../components/Avatar/Avatar";
import Button from "../../components/Button/Button";
import MessageBubble from "./MessageBubble";
import EmojiPicker from "./EmojiPicker";
import useAuth from "../../hooks/useAuth";
import { connectSocket, getSocket } from "../../services/socket";
import { fetchMessagesThunk, setActiveConversation, markSeenLocally } from "../../store/slices/chatSlice";
import { uploadChatFileRequest } from "../../services/api/chatApi";
import "./ChatWindow.css";

const TYPING_STOP_DELAY = 1500;

const ChatWindow = ({ conversationId }) => {
  const dispatch = useDispatch();
  const { projectId } = useParams();
  const { user } = useAuth();
  const { messages, messagesStatus, typingUsers, conversations, onlineUserIds } = useSelector(
    (state) => state.chat
  );
  const [content, setContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const conversation = conversations.find((c) => c._id === conversationId);

  useEffect(() => {
    dispatch(setActiveConversation(conversationId));
    dispatch(fetchMessagesThunk(conversationId));

    // connectSocket(), not getSocket() — a direct deep-link/refresh straight into a
    // conversation URL can mount this before App.jsx's own effect has created the
    // socket yet (child effects fire before parent effects on the same commit).
    const socket = connectSocket();
    socket.emit("room:join", `conversation:${conversationId}`);
    socket.emit("message:seen", { conversationId });
    dispatch(markSeenLocally(conversationId));

    return () => {
      socket?.emit("room:leave", `conversation:${conversationId}`);
      if (isTypingRef.current) {
        socket?.emit("typing:stop", { conversationId });
        isTypingRef.current = false;
      }
      clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId, dispatch]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const handleTyping = (value) => {
    setContent(value);
    const socket = getSocket();
    if (!isTypingRef.current) {
      socket?.emit("typing:start", { conversationId });
      isTypingRef.current = true;
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket?.emit("typing:stop", { conversationId });
      isTypingRef.current = false;
    }, TYPING_STOP_DELAY);
  };

  const sendMessage = (attachments = []) => {
    if (!content.trim() && attachments.length === 0) return;
    const socket = getSocket();
    socket?.emit("message:send", { conversationId, content: content.trim(), attachments });
    setContent("");
    clearTimeout(typingTimeoutRef.current);
    if (isTypingRef.current) {
      socket?.emit("typing:stop", { conversationId });
      isTypingRef.current = false;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadChatFileRequest(formData);
      sendMessage([res.data]);
    } finally {
      setUploading(false);
    }
  };

  const insertEmoji = (emoji) => {
    setContent((prev) => prev + emoji);
    setEmojiOpen(false);
  };

  if (!conversation) {
    return <div className="chat-window chat-window--empty">Loading conversation…</div>;
  }

  const isDm = conversation.type === "dm";
  const isOnline = isDm && onlineUserIds.includes(conversation.otherUser?._id);

  return (
    <div className="chat-window">
      <div className="chat-window__header">
        <Link to={`/projects/${projectId}/chat`} className="chat-window__back" aria-label="Back to conversations">
          <ArrowLeft size={18} />
        </Link>
        {isDm ? (
          <>
            <Avatar name={conversation.otherUser?.name} src={conversation.otherUser?.avatarUrl} size={32} />
            <div>
              <p className="chat-window__title">{conversation.otherUser?.name}</p>
              <span className="text-subtle">
                {isOnline ? (
                  <span className="chat-window__online">
                    <Circle size={8} fill="currentColor" /> Online
                  </span>
                ) : (
                  `Last seen ${new Date(conversation.otherUser?.lastSeenAt).toLocaleString()}`
                )}
              </span>
            </div>
          </>
        ) : (
          <>
            {conversation.type === "group" ? <Users size={20} /> : <Hash size={20} />}
            <p className="chat-window__title">{conversation.name}</p>
          </>
        )}
      </div>

      <div className="chat-window__messages">
        {messagesStatus === "loading" && messages.length === 0 && (
          <p className="text-muted">Loading messages…</p>
        )}
        {messagesStatus === "succeeded" && messages.length === 0 && (
          <p className="text-muted">No messages yet — say hello!</p>
        )}
        {messages.map((message, index) => (
          <MessageBubble
            key={message._id}
            message={message}
            isOwn={message.sender._id === user._id}
            showSender={isDm === false && messages[index - 1]?.sender._id !== message.sender._id}
          />
        ))}
        {typingUsers.length > 0 && (
          <p className="chat-window__typing">
            {typingUsers.map((t) => t.name).join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing…
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <form className="chat-window__composer" onSubmit={handleSubmit}>
        <input ref={fileInputRef} type="file" hidden onChange={handleFileSelected} />
        <button type="button" className="chat-window__icon-btn" onClick={() => fileInputRef.current?.click()}>
          <Paperclip size={18} />
        </button>
        <input
          className="chat-window__input"
          placeholder="Message…"
          value={content}
          onChange={(event) => handleTyping(event.target.value)}
        />
        <div className="chat-window__emoji-wrap">
          <button type="button" className="chat-window__icon-btn" onClick={() => setEmojiOpen((o) => !o)}>
            <Smile size={18} />
          </button>
          {emojiOpen && <EmojiPicker onSelect={insertEmoji} onClose={() => setEmojiOpen(false)} />}
        </div>
        <Button type="submit" size="sm" loading={uploading} disabled={!content.trim() && !uploading}>
          <Send size={16} />
        </Button>
      </form>
    </div>
  );
};

export default ChatWindow;
