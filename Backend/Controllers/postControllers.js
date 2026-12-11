import Comment from "../Models/Comments.js";
import Post from "../Models/Post.js";
import AppError from "../Utils/AppError.js";
import { getIO } from "../Utils/socket.js";
import User from "../Models/User.js";
import Notification from "../Models/Notification.js"

const createPost = async (req, res,next) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: "Post content is required",
      });
    }

    if (content.length > 500) {
      return res.status(400).json({
        message: "Post cannot exceed 500 characters",
      });
    }

    const post = await Post.create({
      content: content.trim(),
      author: req.userId,
    });

    return res.status(201).json({
      message: "Post created successfully",
      post,
    });
  } catch (error) {
    console.log(error);
    next(error);

    // return res.status(500).json({
    //   message: "Server error",
    // });
  }
}

const getPost= async (req, res,next) => {
  try {
    const posts = await Post.find()
      .populate("author", "name email")
      .populate({
        path: "resharedFrom",
        populate: {
          path: "author",
          select: "name email",
        },
      })
      .sort({ createdAt: -1 });

    const postsWithDetails = await Promise.all(
      posts.map(async (post) => {
        const comments = await Comment.find({
          post: post._id,
        })
          .populate("author", "name email")
          .sort({ createdAt: -1 });

        const isLiked = post.likes.some(
          (userId) => userId.toString() === req.userId.toString(),
        );

        return {
          ...post.toObject(),
          likesCount: post.likes.length,
          commentsCount: comments.length,
          comments,
          isLiked,
        };
      }),
    );

    return res.status(200).json({
      posts: postsWithDetails,
    });
  } catch (error) {
    console.log(error);
     next(error)
    // return res.status(500).json({
    //   message: "Server error",
    // });
  }
}

const updatePost =  async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: "Post content is required",
      });
    }

    if (content.length > 500) {
      return res.status(400).json({
        message: "Post cannot exceed 500 characters",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      throw new AppError("Post not found", 404);
    }

    // if (!post) {
    //   return res.status(404).json({
    //     message: "Post not found",
    //   });
    // }

    if (post.author.toString() !== req.userId.toString()) {
      return res.status(403).json({
        message: "You can only edit your own post",
      });
    }

    post.content = content.trim();

    await post.save();

    return res.status(200).json({
      message: "Post updated successfully",
      post,
    });
  } catch (error) {
    console.log(error);
      next(error);
    // return res.status(500).json({
    //   message: "Server error",
    // });
  }
}

const deletePost = async (req, res, next) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);

    if (!post) {
      throw new AppError("Post not found", 404);
    }

    // if (!post) {
    //   return res.status(404).json({
    //     message: "Post not found",
    //   });
    // }

    if (post.author.toString() !== req.userId.toString()) {
      return res.status(403).json({
        message: "You can only delete your own post",
      });
    }

    await Post.findByIdAndDelete(postId);

    return res.status(200).json({
      message: "Post deleted successfully",
    });
  } catch (error) {
    console.log(error);
    next(error);
    // return res.status(500).json({
    //   message: "Server error",
    // });
  }
}

const likePost = async (req, res, next) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);

    if (!post) {
      throw new AppError("Post not found", 404);
    }

    // if (!post) {
    //   return res.status(404).json({
    //     message: "Post not found",
    //   });
    // }

    const alreadyLiked = post.likes.some(
      (userId) => userId.toString() === req.userId.toString(),
    );

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        (userId) => userId.toString() !== req.userId.toString(),
      );
    } else {
      post.likes.push(req.userId);
    }

    await post.save();

    getIO().to(`user:${post.author}`).emit("postLikesUpdated", {
      postId: post._id.toString(),
      likesCount: post.likes.length,
      isLiked: !alreadyLiked,
      userId: req.userId.toString(),
    });

   if (!alreadyLiked && post.author.toString() !== req.userId.toString()) {
     const notification = await Notification.create({
       recipient: post.author,
       sender: req.userId,
       type: "like",
       post: post._id,
     });

     // Send real-time notification to the post owner
     getIO().to(`user:${post.author.toString()}`).emit("newNotification", {
       notificationId: notification._id,
       recipient: post.author.toString(),
       sender: req.userId.toString(),
       type: "like",
       post: post._id.toString(),
       createdAt: notification.createdAt,
     });
   }

    return res.status(200).json({
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: post.likes.length,
    });
  } catch (error) {
    console.log(error);
     next(error);
    // return res.status(500).json({
    //   message: "Server error",
    // });
  }
}


const resharePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const currentUserId = req.userId;

    // Find the original post
    const originalPost = await Post.findById(postId);

    if (!originalPost) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    // Prevent resharing your own post
    if (originalPost.author.toString() === currentUserId.toString()) {
      return res.status(400).json({
        message: "You cannot reshare your own post",
      });
    }

    // Prevent duplicate reshares by the same user
    const existingReshare = await Post.findOne({
      author: currentUserId,
      resharedFrom: originalPost._id,
    });

    if (existingReshare) {
      return res.status(400).json({
        message: "You have already reshared this post",
      });
    }

    // Create a new reshare document
    const reshare = await Post.create({
      content: originalPost.content,
      author: currentUserId,
      resharedFrom: originalPost._id,
    });

    // Create notification for original post owner
    const notification = await Notification.create({
      recipient: originalPost.author,
      sender: currentUserId,
      type: "reshare",
      post: originalPost._id,
    });

    // Send real-time notification
    getIO()
      .to(`user:${originalPost.author.toString()}`)
      .emit("newNotification", {
        notificationId: notification._id.toString(),
        recipient: originalPost.author.toString(),
        sender: currentUserId.toString(),
        type: "reshare",
        post: originalPost._id.toString(),
        createdAt: notification.createdAt,
      });

    return res.status(201).json({
      message: "Post reshared successfully",
      reshare,
    });
  } catch (error) {
    next(error);
  }
};



const getFeed = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // 1. Find the logged-in user
    const currentUser = await User.findById(req.userId);

    if (!currentUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // 2. Get IDs of users I follow + my own ID
    const feedUserIds = [...currentUser.following, req.userId];

    // 3. Fetch posts and populate reshare information
    const posts = await Post.find({
      author: { $in: feedUserIds },
    })
      .populate("author", "name email profilePicture")
      .populate({
        path: "resharedFrom",
        populate: {
          path: "author",
          select: "name email profilePicture",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // 4. Add extra details to every post
    const postsWithDetails = await Promise.all(
      posts.map(async (post) => {
        // Get the original post
        const originalPost = post.resharedFrom || post;

        // Calculate likes of original post
        const likesCount = originalPost.likes.length;

        const isLiked = originalPost.likes.some(
          (userId) => userId.toString() === req.userId.toString(),
        );

        // Get comments of original post
        const comments = await Comment.find({
          post: originalPost._id,
        })
          .populate("author", "name email profilePicture")
          .sort({ createdAt: -1 });

        // Calculate total reshares
        const reshareCount = await Post.countDocuments({
          resharedFrom: originalPost._id,
        });

        // Check whether current user has reshared it
        const isReshared = await Post.exists({
          author: req.userId,
          resharedFrom: originalPost._id,
        });

        return {
          ...post.toObject(),

          // Original post information
          originalPost: originalPost.toObject(),

          // Reshare information
          isReshare: Boolean(post.resharedFrom),

          // Engagement information
          likesCount,
          isLiked,
          commentsCount: comments.length,
          comments,
          reshareCount,
          isReshared: Boolean(isReshared),
        };
      }),
    );

    // 5. Send feed response
    return res.status(200).json({
      posts: postsWithDetails,
    });
  } catch (error) {
    next(error);
  }
};

const getUserPosts = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const posts = await Post.find({
      author: userId,
    })
      .populate("author", "name email")
      .sort({ createdAt: -1 });

    const postsWithDetails = await Promise.all(
      posts.map(async (post) => {
        const likesCount = post.likes.length;

        const isLiked = post.likes.some(
          (id) => id.toString() === req.userId.toString(),
        );

        const comments = await Comment.find({
          post: post._id,
        })
          .populate("author", "name email")
          .sort({ createdAt: -1 });

        return {
          ...post.toObject(),
          likesCount,
          isLiked,
          commentsCount: comments.length,
          comments,
        };
      }),
    );

    return res.status(200).json({
      posts: postsWithDetails,
    });
  } catch (error) {
    next(error);
  }
};




export {
  createPost,
  getPost,
  updatePost,
  deletePost,
  likePost,
  resharePost,
  getFeed,
  getUserPosts,
};