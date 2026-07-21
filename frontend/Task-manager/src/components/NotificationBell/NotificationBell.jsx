import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import Avatar from "../Avatar/Avatar";
import { relativeTime } from "../../utils/relativeTime";
import {
  fetchNotificationsThunk,
  markNotificationReadThunk,
  markAllNotificationsReadThunk,
} from "../../store/slices/notificationsSlice";
import "./NotificationBell.css";

const NotificationBell = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unreadCount, status } = useSelector((state) => state.notifications);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpen = () => {
    setOpen((o) => !o);
    if (status === "idle") dispatch(fetchNotificationsThunk());
  };

  const handleClick = (notification) => {
    if (!notification.read) dispatch(markNotificationReadThunk(notification._id));
    setOpen(false);
    if (notification.link) navigate(notification.link);
  };

  return (
    <div className="notification-bell" ref={wrapperRef}>
      <button className="notification-bell__trigger" onClick={handleOpen} aria-label="Notifications">
        <Bell size={20} />
        {unreadCount > 0 && <span className="notification-bell__badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-bell__dropdown">
          <div className="notification-bell__header">
            <h3>Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={() => dispatch(markAllNotificationsReadThunk())}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="notification-bell__list">
            {items.length === 0 && <p className="text-muted notification-bell__empty">No notifications yet.</p>}
            {items.map((notification) => (
              <button
                key={notification._id}
                className={`notification-bell__item ${!notification.read ? "unread" : ""}`}
                onClick={() => handleClick(notification)}
              >
                <Avatar name={notification.actor?.name || "System"} src={notification.actor?.avatarUrl} size={28} />
                <div className="notification-bell__item-body">
                  <p>{notification.message}</p>
                  <span className="text-subtle">{relativeTime(notification.createdAt)}</span>
                </div>
                {!notification.read && <span className="notification-bell__dot" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
