import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { logoutUser, getNotifications } from "../services/api";
import { socket } from "../services/socket.js";
import ThemeToggle from "./ThemeToggle";

// Keep this component outside Navbar
function NotificationLink({ mobile = false, unreadCount = 0 }) {
  return (
    <Link
      to="/notifications"
      className={`btn btn-ghost btn-sm rounded-xl ${mobile ? "flex-1" : ""}`}
    >
      <span>Notifications</span>

      {unreadCount > 0 && (
        <span className="badge badge-error badge-sm text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}

function Navbar() {
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const seenNotificationIds = useRef(new Set());

  useEffect(() => {
    let mounted = true;

    const loadUnreadCount = async () => {
      try {
        const data = await getNotifications();

        if (mounted) {
          setUnreadCount(data.unreadCount || 0);
        }
      } catch (error) {
        console.error("Failed to load unread notifications:", error.message);
      }
    };

    const handleNewNotification = (data) => {
      console.log("NEW NOTIFICATION RECEIVED:", data);
      if (data?.notificationId) {
        if (seenNotificationIds.current.has(data.notificationId)) return;
        seenNotificationIds.current.add(data.notificationId);
      }

      setUnreadCount((count) => count + 1);
    };

    const handleNotificationsRead = (event) => {
      setUnreadCount(event.detail?.unreadCount ?? 0);
    };

    socket.on("newNotification", handleNewNotification);

    window.addEventListener(
      "socialapp:notifications-read",
      handleNotificationsRead,
    );

    if (!socket.connected) {
      socket.connect();
    }

    loadUnreadCount();

    return () => {
      mounted = false;
      socket.off("newNotification", handleNewNotification);

      window.removeEventListener(
        "socialapp:notifications-read",
        handleNotificationsRead,
      );
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logoutUser();
      socket.disconnect();
      navigate("/login");
    } catch (error) {
      console.log("Logout failed:", error.message);
    }
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-base-300 bg-base-100/90 backdrop-blur-lg">
      <div className="navbar mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex-1">
          <Link
            to="/home"
            className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-lg text-white shadow-lg shadow-violet-500/20">
              S
            </span>

            <span>
              Social
              <span className="text-violet-600 dark:text-violet-400">App</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1 sm:flex">
            <Link to="/home" className="btn btn-ghost btn-sm rounded-xl">
              Home
            </Link>

            <Link to="/profile" className="btn btn-ghost btn-sm rounded-xl">
              Profile
            </Link>

            <NotificationLink unreadCount={unreadCount} />
          </div>

          <ThemeToggle />

          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-error btn-sm rounded-xl text-white"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="flex justify-center gap-2 border-t border-base-300 px-2 py-2 sm:hidden">
        <Link to="/home" className="btn btn-ghost btn-sm flex-1 rounded-xl">
          Home
        </Link>

        <Link to="/profile" className="btn btn-ghost btn-sm flex-1 rounded-xl">
          Profile
        </Link>

        <NotificationLink mobile unreadCount={unreadCount} />
      </div>
    </nav>
  );
}

export default Navbar;
