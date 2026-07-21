import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ChevronDown, LogOut, UserCircle } from "lucide-react";
import Avatar from "../Avatar/Avatar";
import NotificationBell from "../NotificationBell/NotificationBell";
import useAuth from "../../hooks/useAuth";
import { logoutThunk } from "../../store/slices/authSlice";
import "./Navbar.css";

const Navbar = ({ title }) => {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await dispatch(logoutThunk());
    navigate("/login");
  };

  return (
    <header className="navbar">
      <h2 className="navbar__title">{title}</h2>

      <div className="navbar__actions">
        <NotificationBell />
        <div className="navbar__menu" ref={menuRef}>
        <button className="navbar__user" onClick={() => setMenuOpen((open) => !open)}>
          <Avatar name={user?.name} src={user?.avatarUrl} size={32} />
          <span className="navbar__user-name">{user?.name}</span>
          <ChevronDown size={16} />
        </button>

        {menuOpen && (
          <div className="navbar__dropdown">
            <button
              className="navbar__dropdown-item"
              onClick={() => {
                setMenuOpen(false);
                navigate("/profile");
              }}
            >
              <UserCircle size={16} />
              Profile
            </button>
            <button className="navbar__dropdown-item navbar__dropdown-item--danger" onClick={handleLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
