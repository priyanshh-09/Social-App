/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { socket } from "../services/socket";
import { Link } from "react-router";
import {
  likePost,
  postComment,
  resharePost,
  deletePost,
} from "../services/api";

function PostCard({ post, onPostDeleted }) {
  const originalPost = post.originalPost || post;
  const contentPostId = originalPost._id;

  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [isLiked, setIsLiked] = useState(post.isLiked || false);
  const [isLikeLoading, setIsLikeLoading] = useState(false);

  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [comments, setComments] = useState(post.comments || []);
  const [commentText, setCommentText] = useState("");
  const [isCommentLoading, setIsCommentLoading] = useState(false);

  const [isReshared, setIsReshared] = useState(post.isReshared || false);
  const [reshareCount, setReshareCount] = useState(post.reshareCount || 0);
  const [isReshareLoading, setIsReshareLoading] = useState(false);

  const [toast, setToast] = useState(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  // Sync post data
  useEffect(() => {
    setLikesCount(post.likesCount || 0);
    setIsLiked(post.isLiked || false);
  }, [post.likesCount, post.isLiked]);

  useEffect(() => {
    setComments(post.comments || []);
    setCommentsCount(post.commentsCount || 0);
  }, [post.comments, post.commentsCount]);

  useEffect(() => {
    setIsReshared(post.isReshared || false);
    setReshareCount(post.reshareCount || 0);
  }, [post.isReshared, post.reshareCount]);

  // Automatically hide toast
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 3000);

    return () => clearTimeout(timer);
  }, [toast]);

  // Listen for like updates
  useEffect(() => {
    const handlePostLikesUpdated = (data) => {
      if (data.postId !== contentPostId.toString()) return;
      setLikesCount(data.likesCount);
    };

    socket.on("postLikesUpdated", handlePostLikesUpdated);

    return () => {
      socket.off("postLikesUpdated", handlePostLikesUpdated);
    };
  }, [contentPostId]);

  // Listen for new comments
  useEffect(() => {
    const handleNewComment = (data) => {
      if (data.postId !== contentPostId.toString()) return;

      setComments((previous) => {
        if (previous.some((comment) => comment._id === data.comment._id)) {
          return previous;
        }

        return [...previous, data.comment];
      });

      setCommentsCount((count) => count + 1);
    };

    socket.on("newComment", handleNewComment);

    return () => {
      socket.off("newComment", handleNewComment);
    };
  }, [contentPostId]);

  // Like post
  const handleLike = async () => {
    if (isLikeLoading) return;

    try {
      setIsLikeLoading(true);

      const data = await likePost(contentPostId);

      setLikesCount(data.likesCount);
      setIsLiked(data.isLiked ?? !isLiked);
    } catch (error) {
      setToast({
        type: "error",
        message: error.message || "Failed to like post",
      });
    } finally {
      setIsLikeLoading(false);
    }
  };

  // Delete post
  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?",
    );

    if (!confirmed) return;

    try {
      setIsDeleteLoading(true);

      await deletePost(post._id);

      onPostDeleted?.(post._id);

      setToast({
        type: "success",
        message: "Post deleted successfully!",
      });
    } catch (error) {
      setToast({
        type: "error",
        message: error.message || "Failed to delete post",
      });
    } finally {
      setIsDeleteLoading(false);
    }
  };

  // Add comment
  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    const content = commentText.trim();

    if (!content || isCommentLoading) return;

    try {
      setIsCommentLoading(true);

      await postComment(contentPostId, content);

      setCommentText("");

      setToast({
        type: "success",
        message: "Comment added successfully!",
      });
    } catch (error) {
      setToast({
        type: "error",
        message: error.message || "Failed to add comment",
      });
    } finally {
      setIsCommentLoading(false);
    }
  };

  // Reshare post
  const handleReshare = async () => {
    if (isReshareLoading || isReshared) return;

    try {
      setIsReshareLoading(true);

      await resharePost(contentPostId);

      setIsReshared(true);
      setReshareCount((count) => count + 1);

      setToast({
        type: "success",
        message: "Post reshared successfully!",
      });
    } catch (error) {
      setToast({
        type: "error",
        message: error.message || "Failed to reshare post",
      });
    } finally {
      setIsReshareLoading(false);
    }
  };

  return (
    <article className="card relative overflow-hidden border border-base-300 bg-base-100 shadow-lg shadow-base-300/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      {/* Toast message */}
      {toast && (
        <div className="absolute right-3 top-3 z-20">
          <div
            role="status"
            className={`alert ${
              toast.type === "success" ? "alert-success" : "alert-error"
            } flex max-w-xs gap-2 py-3 text-sm shadow-lg`}
          >
            <span>{toast.type === "success" ? "✓" : "!"}</span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <div className="h-1.5 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-blue-500" />

      <div className="card-body gap-4 p-4 sm:p-6">
        {/* Reshare information */}
        {post.isReshare && (
          <div className="flex items-center gap-2 text-sm text-base-content/60">
            <span className="text-lg">🔁</span>

            <span>
              Reshared by{" "}
              <Link
                to={`/users/${post.author?._id}`}
                className="font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                {post.author?.name || "Unknown user"}
              </Link>
            </span>
          </div>
        )}

        {/* Original author */}
        <div className="flex items-center gap-3">
          <div className="avatar placeholder">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-lg font-bold text-white">
              <span>
                {originalPost.author?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <Link
              to={`/users/${originalPost.author?._id}`}
              className="font-bold transition-colors hover:text-violet-600"
            >
              {originalPost.author?.name || "User"}
            </Link>

            <p className="text-xs text-base-content/60">
              {post.isReshare ? "Original author" : "Community member"}
            </p>
          </div>

          {/* Post badge and Delete button */}
          <div className="flex items-center gap-2">
            <span className="badge badge-outline border-violet-400/40 text-violet-600 dark:text-violet-300">
              {post.isReshare ? "Reshared post" : "Post"}
            </span>

            {post.isOwner && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleteLoading}
                className="btn btn-ghost btn-sm text-error"
              >
                {isDeleteLoading ? "Deleting..." : "🗑️ Delete"}
              </button>
            )}
          </div>
        </div>

        {/* Original post content */}
        <div className="whitespace-pre-wrap break-words text-sm leading-7 sm:text-base">
          {originalPost.content || post.content}
        </div>

        {/* Counts */}
        <div className="flex flex-wrap items-center gap-4 border-b border-base-300 pb-3 text-sm text-base-content/60">
          <span>
            {likesCount} {likesCount === 1 ? "like" : "likes"}
          </span>

          <span>
            {commentsCount} {commentsCount === 1 ? "comment" : "comments"}
          </span>

          <span>
            {reshareCount} {reshareCount === 1 ? "reshare" : "reshares"}
          </span>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLike}
            disabled={isLikeLoading}
            className={`btn btn-sm flex-1 rounded-xl sm:flex-none ${
              isLiked ? "btn-primary" : "btn-ghost"
            }`}
          >
            {isLikeLoading ? "Loading..." : isLiked ? "♥ Liked" : "♡ Like"}
          </button>

          <a
            href={`#comment-${contentPostId}`}
            className="btn btn-ghost btn-sm flex-1 rounded-xl sm:flex-none"
          >
            💬 Comment
          </a>

          <button
            type="button"
            onClick={handleReshare}
            disabled={isReshareLoading || isReshared}
            className={`btn btn-sm flex-1 rounded-xl sm:flex-none ${
              isReshared ? "btn-success" : "btn-ghost"
            }`}
          >
            {isReshareLoading
              ? "Resharing..."
              : isReshared
                ? "✓ Reshared"
                : "🔁 Reshare"}
          </button>
        </div>

        {/* Comment form */}
        <form
          id={`comment-${contentPostId}`}
          onSubmit={handleCommentSubmit}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Write a comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength={300}
            className="input input-bordered input-sm min-w-0 flex-1 rounded-xl focus:border-violet-500"
          />

          <button
            type="submit"
            disabled={isCommentLoading || !commentText.trim()}
            className="btn btn-primary btn-sm rounded-xl"
          >
            {isCommentLoading ? "..." : "Send"}
          </button>
        </form>

        {/* Recent comments */}
        {comments.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold">Recent comments</h4>

            {comments.map((comment) => (
              <div key={comment._id} className="rounded-xl bg-base-200/70 p-3">
                <p className="text-sm font-semibold">
                  {comment.author?.name || "User"}
                </p>

                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-base-content/80">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export default PostCard;
