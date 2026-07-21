import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Plus, Hash, Users, Circle } from "lucide-react";
import Avatar from "../../components/Avatar/Avatar";
import NewDmModal from "./NewDmModal";
import NewGroupModal from "./NewGroupModal";
import "./ConversationList.css";

const ConversationList = ({ activeId, projectId }) => {
  const navigate = useNavigate();
  const { conversations } = useSelector((state) => state.chat);
  const onlineUserIds = useSelector((state) => state.chat.onlineUserIds);
  const members = useSelector((state) => state.members.items);
  const [dmModalOpen, setDmModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);

  const memberUserIds = new Set(members.map((m) => m.user._id));

  const projectChat = conversations.find((c) => c.type === "project" && c.projectId === projectId);
  const groups = conversations.filter((c) => c.type === "group" && c.projectId === projectId);
  // A DM only shows here if the other person is currently a member of *this*
  // project — chat is scoped per-project, not a global inbox.
  const dms = conversations.filter((c) => c.type === "dm" && memberUserIds.has(c.otherUser?._id));

  const goTo = (id) => navigate(`/projects/${projectId}/chat/${id}`);

  return (
    <div className="conversation-list">
      <div className="conversation-list__header">
        <h3>Chat</h3>
      </div>

      <div className="conversation-list__section">
        <p className="conversation-list__label">Project Chat</p>
        {projectChat && (
          <button
            className={`conversation-list__item ${activeId === projectChat._id ? "active" : ""}`}
            onClick={() => goTo(projectChat._id)}
          >
            <Hash size={16} />
            <span className="conversation-list__name">{projectChat.name}</span>
            {projectChat.unreadCount > 0 && (
              <span className="conversation-list__badge">{projectChat.unreadCount}</span>
            )}
          </button>
        )}
      </div>

      <div className="conversation-list__section">
        <div className="conversation-list__label-row">
          <p className="conversation-list__label">Custom Groups</p>
          <button className="conversation-list__new-dm" onClick={() => setGroupModalOpen(true)} aria-label="New group">
            <Plus size={14} />
          </button>
        </div>
        {groups.map((conversation) => (
          <button
            key={conversation._id}
            className={`conversation-list__item ${activeId === conversation._id ? "active" : ""}`}
            onClick={() => goTo(conversation._id)}
          >
            <Users size={16} />
            <span className="conversation-list__name">{conversation.name}</span>
            {conversation.unreadCount > 0 && (
              <span className="conversation-list__badge">{conversation.unreadCount}</span>
            )}
          </button>
        ))}
        {groups.length === 0 && <p className="text-subtle conversation-list__empty">No custom groups yet</p>}
      </div>

      <div className="conversation-list__section">
        <div className="conversation-list__label-row">
          <p className="conversation-list__label">Direct Messages</p>
          <button className="conversation-list__new-dm" onClick={() => setDmModalOpen(true)} aria-label="New message">
            <Plus size={14} />
          </button>
        </div>
        {dms.map((conversation) => {
          const isOnline = onlineUserIds.includes(conversation.otherUser?._id);
          return (
            <button
              key={conversation._id}
              className={`conversation-list__item ${activeId === conversation._id ? "active" : ""}`}
              onClick={() => goTo(conversation._id)}
            >
              <span className="conversation-list__avatar-wrap">
                <Avatar name={conversation.otherUser?.name} src={conversation.otherUser?.avatarUrl} size={22} />
                {isOnline && <Circle className="conversation-list__online-dot" size={8} fill="currentColor" />}
              </span>
              <span className="conversation-list__name">{conversation.otherUser?.name}</span>
              {conversation.unreadCount > 0 && (
                <span className="conversation-list__badge">{conversation.unreadCount}</span>
              )}
            </button>
          );
        })}
        {dms.length === 0 && <p className="text-subtle conversation-list__empty">No conversations yet</p>}
      </div>

      <NewDmModal isOpen={dmModalOpen} onClose={() => setDmModalOpen(false)} projectId={projectId} onNavigate={goTo} />
      <NewGroupModal
        isOpen={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        projectId={projectId}
        onCreated={goTo}
      />
    </div>
  );
};

export default ConversationList;
