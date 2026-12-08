
package com.taskflow.service;

import com.taskflow.dto.request.CommentRequestDTO;
import com.taskflow.dto.response.CommentResponseDTO;

import com.taskflow.entity.Comment;
import com.taskflow.entity.Task;
import com.taskflow.entity.User;
import com.taskflow.entity.NotificationType;

import com.taskflow.exception.ResourceNotFoundException;

import com.taskflow.repository.CommentRepository;
import com.taskflow.repository.TaskRepository;
import com.taskflow.repository.UserRepository;
import com.taskflow.repository.ProjectMemberRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final NotificationService notificationService;
    private final AuthenticatedUserService authenticatedUserService;
    private final ActivityLogService activityLogService;

    public CommentService(
            CommentRepository commentRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectMemberRepository projectMemberRepository,
            NotificationService notificationService,
            AuthenticatedUserService authenticatedUserService, ActivityLogService activityLogService) {

        this.commentRepository = commentRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.notificationService = notificationService;
        this.authenticatedUserService = authenticatedUserService;
        this.activityLogService = activityLogService;
    }

    // Convert Comment entity into response DTO
    private CommentResponseDTO mapToResponse(Comment comment) {

        return new CommentResponseDTO(
                comment.getId(),
                comment.getContent(),
                comment.getTask().getId(),
                comment.getUser().getId(),
                comment.getUser().getName(),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }

    // Get the currently authenticated user for activity descriptions.
    private User getAuthenticatedUser() {
        return userRepository.findById(authenticatedUserService.getCurrentUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Authenticated user not found"));
    }

    // Check whether logged-in user can access the task's project
    private void checkProjectAccess(Task task) {

        String role = authenticatedUserService.getCurrentUserRole();
        Long currentUserId = authenticatedUserService.getCurrentUserId();

        if ("ADMIN".equals(role)) {
            return;
        }

        if ("PROJECT_MANAGER".equals(role)
                && task.getProject().getCreatedBy()
                .getId().equals(currentUserId)) {
            return;
        }

        if ("MEMBER".equals(role)
                && projectMemberRepository.existsByProject_IdAndUser_Id(
                task.getProject().getId(), currentUserId)) {
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to access comments in this project");
    }

    // Check whether logged-in user can edit a comment
    private void checkCommentEditAccess(Comment comment) {

        String role = authenticatedUserService.getCurrentUserRole();
        Long currentUserId = authenticatedUserService.getCurrentUserId();

        // Admin can edit any comment
        if ("ADMIN".equals(role)) {
            return;
        }

        // Project Manager can edit comments in their own projects
        if ("PROJECT_MANAGER".equals(role)
                && comment.getTask().getProject()
                .getCreatedBy().getId().equals(currentUserId)) {
            return;
        }

        // A user can edit their own comment
        if (comment.getUser().getId().equals(currentUserId)) {
            checkProjectAccess(comment.getTask());
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to edit this comment");
    }

    // Add a comment
    @Transactional
    public CommentResponseDTO addComment(CommentRequestDTO request) {

        Task task = taskRepository.findById(request.getTaskId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Task not found with id: " + request.getTaskId()));

        checkProjectAccess(task);

        // Identify author using authenticated user
        User user = userRepository.findById(
                        authenticatedUserService.getCurrentUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Authenticated user not found"));

        Comment comment = new Comment();

        comment.setContent(request.getContent().trim());
        comment.setTask(task);
        comment.setUser(user);

        Comment savedComment = commentRepository.save(comment);

        // Record comment activity
        activityLogService.logActivity(
                "TASK_COMMENT_ADDED",
                user.getName() + " added a comment to task: "
                        + task.getTitle(),
                task.getProject(),
                task
        );

        // Notify assigned user if different from commenter
        if (task.getAssignedTo() != null) {

            Long assignedUserId = task.getAssignedTo().getId();

            if (!assignedUserId.equals(user.getId())) {

                notificationService.createNotification(
                        assignedUserId,
                        "A new comment was added to your task: "
                                + task.getTitle(),
                        NotificationType.NEW_COMMENT
                );
            }
        }

        return mapToResponse(savedComment);
    }

    // Get comments for a particular task
    // Latest comments appear first
    @Transactional(readOnly = true)
    public List<CommentResponseDTO> getCommentsByTask(Long taskId) {

        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Task not found with id: " + taskId));

        checkProjectAccess(task);

        return commentRepository
                .findByTask_IdOrderByCreatedAtDesc(taskId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get comments written by a particular user
    @Transactional(readOnly = true)
    public List<CommentResponseDTO> getCommentsByUser(Long userId) {

        String role = authenticatedUserService.getCurrentUserRole();
        Long currentUserId = authenticatedUserService.getCurrentUserId();

        // Users can view their own comments.
        // Admin can view comments of any user.
        if (!"ADMIN".equals(role) && !currentUserId.equals(userId)) {
            throw new AccessDeniedException(
                    "You can only view your own comments");
        }

        userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + userId));

        return commentRepository.findByUser_Id(userId)
                .stream()
                .filter(comment -> {
                    try {
                        checkProjectAccess(comment.getTask());
                        return true;
                    } catch (AccessDeniedException ex) {
                        return false;
                    }
                })
                .map(this::mapToResponse)
                .toList();
    }

    // Edit a comment
    @Transactional
    public CommentResponseDTO updateComment(
            Long commentId, String content) {

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Comment not found with id: " + commentId));

        checkCommentEditAccess(comment);

        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException(
                    "Comment content cannot be empty");
        }

        if (content.trim().length() > 2000) {
            throw new IllegalArgumentException(
                    "Comment cannot exceed 2000 characters");
        }

        comment.setContent(content.trim());

        Comment updatedComment = commentRepository.save(comment);

        User currentUser = getAuthenticatedUser();

        // Record comment update in the task activity timeline.
        activityLogService.logActivity(
                "TASK_COMMENT_UPDATED",
                currentUser.getName() + " updated a comment on task: "
                        + comment.getTask().getTitle(),
                comment.getTask().getProject(),
                comment.getTask()
        );

        return mapToResponse(updatedComment);
    }

    // Delete a comment
    @Transactional
    public void deleteComment(Long commentId) {

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Comment not found with id: " + commentId));

        String role = authenticatedUserService.getCurrentUserRole();
        Long currentUserId = authenticatedUserService.getCurrentUserId();

        boolean canDelete = false;

        // Admin can delete any comment.
        if ("ADMIN".equals(role)) {
            canDelete = true;
        }

        // Project Manager can delete comments in their own projects.
        else if ("PROJECT_MANAGER".equals(role)
                && comment.getTask().getProject()
                .getCreatedBy().getId().equals(currentUserId)) {
            canDelete = true;
        }

        // A user can delete their own comment if they can access the project.
        else if (comment.getUser().getId().equals(currentUserId)) {
            checkProjectAccess(comment.getTask());
            canDelete = true;
        }

        if (!canDelete) {
            throw new AccessDeniedException(
                    "You are not allowed to delete this comment");
        }

        User currentUser = getAuthenticatedUser();

        // Record the activity before deleting the comment.
        activityLogService.logActivity(
                "TASK_COMMENT_DELETED",
                currentUser.getName() + " deleted a comment on task: "
                        + comment.getTask().getTitle(),
                comment.getTask().getProject(),
                comment.getTask()
        );

        commentRepository.delete(comment);
    }
}