
import api from "./api";

const commentService = {
  // Add a comment to a task
  addComment: async (commentData) => {
    const response = await api.post("/comments", commentData);
    return response.data;
  },

  // Get all comments for a task
  getCommentsByTask: async (taskId) => {
    const response = await api.get(`/comments/task/${taskId}`);
    return response.data;
  },

  // Get comments written by a user
  getCommentsByUser: async (userId) => {
    const response = await api.get(`/comments/user/${userId}`);
    return response.data;
  },

  // Update an existing comment
  updateComment: async (commentId, content) => {
    const response = await api.put(`/comments/${commentId}`, {
      content,
    });
    return response.data;
  },

  // Delete a comment
  deleteComment: async (commentId) => {
    await api.delete(`/comments/${commentId}`);
  },
};

export default commentService;
