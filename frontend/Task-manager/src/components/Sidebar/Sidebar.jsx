import { useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  LayoutGrid,
  KanbanSquare,
  Users,
  Settings,
  UserCircle,
  ChevronsLeft,
  ChevronsRight,
  FolderKanban,
  Files,
  MessageSquare,
  Flame,
} from "lucide-react";
import "./Sidebar.css";

const navLinkClass = ({ isActive }) => `sidebar__item ${isActive ? "sidebar__item--active" : ""}`;

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { projectId } = useParams();
  const currentProject = useSelector((state) => state.projects.current);
  const chatUnreadTotal = useSelector((state) =>
    state.chat.conversations
      .filter((c) => c.projectId === projectId)
      .reduce((sum, c) => sum + (c.unreadCount || 0), 0)
  );

  return (
    <aside className={`sidebar ${collapsed ? "sidebar--collapsed" : ""}`}>
      <div className="sidebar__brand">
        <FolderKanban size={22} />
        {!collapsed && <span>PM Tool</span>}
      </div>

      <nav className="sidebar__section">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutGrid size={18} />
          {!collapsed && <span>My Projects</span>}
        </NavLink>
        <NavLink to="/priorities" className={navLinkClass}>
          <Flame size={18} />
          {!collapsed && <span>My Priorities</span>}
        </NavLink>
      </nav>

      {projectId && (
        <nav className="sidebar__section">
          {!collapsed && (
            <p className="sidebar__section-label">{currentProject?.name || "Project"}</p>
          )}
          <NavLink to={`/projects/${projectId}/board`} className={navLinkClass}>
            <KanbanSquare size={18} />
            {!collapsed && <span>Board</span>}
          </NavLink>
          <NavLink to={`/projects/${projectId}/files`} className={navLinkClass}>
            <Files size={18} />
            {!collapsed && <span>Files</span>}
          </NavLink>
          <NavLink to={`/projects/${projectId}/members`} className={navLinkClass}>
            <Users size={18} />
            {!collapsed && <span>Members</span>}
          </NavLink>
          <NavLink to={`/projects/${projectId}/chat`} className={navLinkClass}>
            <MessageSquare size={18} />
            {!collapsed && <span>Chat</span>}
            {chatUnreadTotal > 0 && <span className="sidebar__badge">{chatUnreadTotal}</span>}
          </NavLink>
          <NavLink to={`/projects/${projectId}/settings`} className={navLinkClass}>
            <Settings size={18} />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </nav>
      )}

      <div className="sidebar__footer">
        <NavLink to="/profile" className={navLinkClass}>
          <UserCircle size={18} />
          {!collapsed && <span>Profile</span>}
        </NavLink>
        <NavLink to="/settings" className={navLinkClass}>
          <Settings size={18} />
          {!collapsed && <span>Account Settings</span>}
        </NavLink>
        <button className="sidebar__collapse" onClick={() => setCollapsed((c) => !c)}>
          {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
