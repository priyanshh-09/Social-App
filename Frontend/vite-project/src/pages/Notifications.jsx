import { useEffect, useState } from "react";
import { Link } from "react-router";
import Navbar from "../components/Navbar";
import { socket } from "../services/socket.js";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getNotifications();

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err.message || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

useEffect(() => {
  const loadNotifications = async () => {
    try {
      const data = await getNotifications();

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);

      window.dispatchEvent(
        new CustomEvent("socialapp:notifications-read", {
          detail: { unreadCount: data.unreadCount || 0 },
        }),
      );
    } catch (err) {
      setError(err.message || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  const handleNewNotification = async () => {
    try {
      const data = await getNotifications();

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);

      window.dispatchEvent(
        new CustomEvent("socialapp:notifications-read", {
          detail: { unreadCount: data.unreadCount || 0 },
        }),
      );
    } catch (err) {
      setError(err.message || "Failed to refresh notifications");
    }
  };

  socket.on("newNotification", handleNewNotification);
  loadNotifications();

  return () => {
    socket.off("newNotification", handleNewNotification);
  };
}, []);

  // Mark one notification as read
  const markAsRead = async (notificationId) => {
    const notification = notifications.find(
      (item) => item._id === notificationId,
    );

    if (!notification || notification.isRead) return;

    try {
      await markNotificationAsRead(notificationId);

      setNotifications((current) =>
        current.map((item) =>
          item._id === notificationId ? { ...item, isRead: true } : item,
        ),
      );

      const nextCount = Math.max(0, unreadCount - 1);

      setUnreadCount(nextCount);

      window.dispatchEvent(
        new CustomEvent("socialapp:notifications-read", {
          detail: { unreadCount: nextCount },
        }),
      );
    } catch (err) {
      setError(err.message || "Could not update notification");
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    if (unreadCount === 0 || updating) return;

    try {
      setUpdating(true);
      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        })),
      );

     setUnreadCount(0);

     window.dispatchEvent(
       new CustomEvent("socialapp:notifications-read", {
         detail: { unreadCount: 0 },
       }),
     );
    } catch (err) {
      setError(err.message || "Could not update notifications");
    } finally {
      setUpdating(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "like":
        return "♥";
      case "comment":
        return "💬";
      case "follow":
        return "👤";
      case "reshare":
        return "🔁";
      default:
        return "🔔";
    }
  };

  const getNotificationMessage = (notification) => {
    switch (notification.type) {
      case "like":
        return "liked your post.";
      case "comment":
        return "commented on your post.";
      case "follow":
        return "started following you.";
      case "reshare":
        return "reshared your post.";
      default:
        return "interacted with you.";
    }
  };

  const getTimeAgo = (date) => {
    if (!date) return "";

    const timestamp = new Date(date).getTime();

    if (Number.isNaN(timestamp)) return "";

    const seconds = Math.max(0, Math.floor((currentTime - timestamp) / 1000));

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return new Date(date).toLocaleDateString();
  };

  const getInitial = (name) => {
    return name?.charAt(0)?.toUpperCase() || "?";
  };

  return (
    <div className="min-h-screen bg-base-200 text-base-content transition-colors duration-300">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Page heading */}
        <section className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            Stay connected
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                Notifications
              </h1>

              <p className="mt-2 text-sm text-base-content/60 sm:text-base">
                See what's happening in your community.
              </p>
            </div>

            {unreadCount > 0 && (
              <span className="badge badge-primary badge-lg">
                {unreadCount} unread
              </span>
            )}
          </div>
        </section>

        {/* Notifications card */}
        <section className="card overflow-hidden border border-base-300 bg-base-100 shadow-lg shadow-base-300/10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 p-4 sm:p-5">
            <div>
              <h2 className="font-extrabold">Your activity</h2>
              <p className="mt-1 text-xs text-base-content/50">
                Updates from your community
              </p>
            </div>

            {/* Always visible */}
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || updating}
              className="btn btn-ghost btn-sm rounded-xl text-primary"
            >
              {updating
                ? "Updating..."
                : unreadCount === 0
                  ? "All caught up"
                  : "Mark all as read"}
            </button>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="space-y-4 p-5">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex items-center gap-4">
                  <div className="skeleton h-12 w-12 shrink-0 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-3/4" />
                    <div className="skeleton h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <p className="text-sm text-error">{error}</p>

              <button
                onClick={fetchNotifications}
                className="btn btn-primary btn-sm mt-4 rounded-xl"
              >
                Try again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-4xl">
                🔔
              </div>

              <h3 className="text-lg font-extrabold">You're all caught up!</h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-base-content/60">
                When someone likes your posts, comments, or follows you, you'll
                see their activity here.
              </p>

              <Link to="/home" className="btn btn-primary mt-6 rounded-xl">
                Explore your feed
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-base-300">
              {notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`flex items-start gap-3 p-4 transition-colors hover:bg-base-200/70 sm:gap-4 sm:p-5 ${
                    notification.isRead ? "bg-base-100" : "bg-primary/5"
                  }`}
                >
                  {/* Clickable profile picture */}
                  <Link
                    to={`/users/${notification.sender?._id}`}
                    onClick={() => markAsRead(notification._id)}
                    className="avatar placeholder shrink-0"
                    aria-label={`View ${notification.sender?.name || "user"}'s profile`}
                  >
                    {notification.sender?.profilePicture?.url ? (
                      <div className="h-12 w-12 rounded-2xl">
                        <img
                          src={notification.sender.profilePicture.url}
                          alt={notification.sender.name || "User"}
                          className="rounded-2xl object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-lg font-bold text-white">
                        <span>{getInitial(notification.sender?.name)}</span>
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    {/* Clickable sender name */}
                    <p className="text-sm leading-6">
                      <Link
                        to={`/users/${notification.sender?._id}`}
                        onClick={() => markAsRead(notification._id)}
                        className="font-bold hover:text-primary hover:underline"
                      >
                        {notification.sender?.name || "Someone"}
                      </Link>{" "}
                      <button
                        type="button"
                        onClick={() => markAsRead(notification._id)}
                        className="text-left text-base-content/80"
                      >
                        {getNotificationMessage(notification)}
                      </button>
                    </p>

                    {notification.comment?.content && (
                      <p className="mt-1 text-sm italic text-base-content/60">
                        "{notification.comment.content}"
                      </p>
                    )}

                    <p className="mt-1 text-xs text-base-content/50">
                      {getNotificationIcon(notification.type)}{" "}
                      {getTimeAgo(notification.createdAt)}
                    </p>
                  </div>

                  {!notification.isRead && (
                    <span
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                      aria-label="Unread notification"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-base-content/40">
          Made for your community · SocialApp
        </footer>
      </main>
    </div>
  );
}

export default Notifications;
