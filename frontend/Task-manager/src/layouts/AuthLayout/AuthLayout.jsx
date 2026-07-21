import { Outlet } from "react-router-dom";
import { FolderKanban } from "lucide-react";
import "./AuthLayout.css";

const AuthLayout = () => (
  <div className="auth-layout">
    <div className="auth-layout__brand">
      <div className="auth-layout__brand-inner">
        <div className="auth-layout__logo">
          <FolderKanban size={28} />
          <span>PM Tool</span>
        </div>
        <h1>Plan, assign, and ship work as a team.</h1>
        <p>Per-project roles, Kanban boards, and a workspace built for how your team actually works.</p>
      </div>
    </div>
    <div className="auth-layout__form">
      <Outlet />
    </div>
  </div>
);

export default AuthLayout;
