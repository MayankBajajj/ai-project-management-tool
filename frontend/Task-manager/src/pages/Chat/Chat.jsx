import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { MessageSquare } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import { fetchConversationsThunk } from "../../store/slices/chatSlice";
import { fetchMembersThunk } from "../../store/slices/membersSlice";
import ConversationList from "./ConversationList";
import ChatWindow from "./ChatWindow";
import "./Chat.css";

// Chat lives inside a project — the group chat, this project's custom sub-groups,
// and DMs restricted to this project's members. There is no cross-project inbox.
const Chat = () => {
  usePageTitle("Chat");
  const { projectId, conversationId } = useParams();
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchConversationsThunk());
    dispatch(fetchMembersThunk(projectId));
  }, [projectId, dispatch]);

  return (
    <div className={`chat-page ${conversationId ? "chat-page--conversation-active" : ""}`}>
      <ConversationList activeId={conversationId} projectId={projectId} />
      {conversationId ? (
        <ChatWindow conversationId={conversationId} />
      ) : (
        <div className="chat-window chat-window--empty">
          <MessageSquare size={40} />
          <p>Select a conversation to start chatting.</p>
        </div>
      )}
    </div>
  );
};

export default Chat;
