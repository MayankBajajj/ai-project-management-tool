import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../../components/Sidebar/Sidebar";
import Navbar from "../../components/Navbar/Navbar";
import AIChatWidget from "../../components/AIChatWidget/AIChatWidget";
import "./AppLayout.css";

const AppLayout = () => {
  const [title, setTitle] = useState("Dashboard");

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-layout__main">
        <Navbar title={title} />
        <main className="app-layout__content">
          <Outlet context={{ setTitle }} />
        </main>
      </div>
      <AIChatWidget />
    </div>
  );
};

export default AppLayout;
