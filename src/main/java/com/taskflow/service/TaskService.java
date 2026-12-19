
package com.taskflow.service;

import com.taskflow.dto.request.TaskRequestDTO;
import com.taskflow.dto.request.TaskUpdateRequestDTO;
import com.taskflow.dto.response.TaskResponseDTO;

import com.taskflow.entity.*;
import com.taskflow.exception.ResourceNotFoundException;

import com.taskflow.repository.ProjectRepository;
import com.taskflow.repository.ProjectMemberRepository;
import com.taskflow.repository.TaskRepository;
import com.taskflow.repository.UserRepository;
import com.taskflow.repository.ActivityLogRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuthenticatedUserService authenticatedUserService;
    private final EmailService emailService;
    private final ActivityLogService activityLogService;
    private final ActivityLogRepository activityLogRepository;

    public TaskService(
            TaskRepository taskRepository,
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            AuthenticatedUserService authenticatedUserService,
            EmailService emailService,
            ActivityLogService activityLogService,
            ActivityLogRepository activityLogRepository) {

        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.authenticatedUserService = authenticatedUserService;
        this.emailService = emailService;
        this.activityLogService = activityLogService;
        this.activityLogRepository = activityLogRepository;
    }

    // Convert Task entity into TaskResponseDTO
    TaskResponseDTO mapToResponse(Task task) {

        return new TaskResponseDTO(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                task.getProject().getId(),
                task.getProject().getName(),
                task.getAssignedTo().getId(),
                task.getAssignedTo().getName(),
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }

    // Get current user's role
    private String getCurrentRole() {
        return authenticatedUserService.getCurrentUserRole();
    }

    // Get current user's ID
    private Long getCurrentUserId() {
        return authenticatedUserService.getCurrentUserId();
    }

    // Check whether the current user can manage a project's tasks.
// ADMIN: all projects.
// PROJECT_MANAGER: projects they created or joined.
    private void checkProjectManagementAccess(Project project) {

        String role = getCurrentRole();
        Long currentUserId = getCurrentUserId();

        if ("ADMIN".equals(role)) {
            return;
        }

        if ("PROJECT_MANAGER".equals(role)) {

            boolean isCreator = project.getCreatedBy().getId()
                    .equals(currentUserId);

            boolean isProjectMember =
                    projectMemberRepository.existsByProject_IdAndUser_Id(
                            project.getId(), currentUserId);

            if (isCreator || isProjectMember) {
                return;
            }
        }

        throw new AccessDeniedException(
                "You are not allowed to manage tasks in this project");
    }

    // Check whether the current user can view a project's tasks.
// ADMIN: all projects.
// PROJECT_MANAGER: projects they created or joined.
// MEMBER: projects they belong to.
    private void checkProjectViewAccess(Project project) {

        String role = getCurrentRole();
        Long currentUserId = getCurrentUserId();

        if ("ADMIN".equals(role)) {
            return;
        }

        if ("PROJECT_MANAGER".equals(role)) {

            boolean isCreator = project.getCreatedBy().getId()
                    .equals(currentUserId);

            boolean isProjectMember =
                    projectMemberRepository.existsByProject_IdAndUser_Id(
                            project.getId(), currentUserId);

            if (isCreator || isProjectMember) {
                return;
            }
        }

        if ("MEMBER".equals(role)
                && projectMemberRepository.existsByProject_IdAndUser_Id(
                project.getId(), currentUserId)) {
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to view tasks in this project");
    }
    // Create a new task
    @Transactional
    public TaskResponseDTO createTask(TaskRequestDTO request) {

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Project not found with id: "
                                        + request.getProjectId()));

        checkProjectManagementAccess(project);

        User user = userRepository.findById(request.getAssignedToUserId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with id: "
                                        + request.getAssignedToUserId()));

        // The assigned user must belong to the project
        if (!projectMemberRepository.existsByProject_IdAndUser_Id(
                project.getId(), user.getId())) {
            throw new IllegalArgumentException(
                    "Assigned user must be a member of the project");
        }

        Task task = new Task();

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setStatus(request.getStatus());
        task.setPriority(request.getPriority());
        task.setDueDate(request.getDueDate());
        task.setProject(project);
        task.setAssignedTo(user);

        Task savedTask = taskRepository.save(task);

        // Record task creation
        activityLogService.logActivity(
                "TASK_CREATED",
                "Created task: " + savedTask.getTitle()
                        + " in project: " + project.getName(),
                project,
                savedTask
        );

        // Record task assignment
        activityLogService.logActivity(
                "TASK_ASSIGNED",
                "Assigned task '" + savedTask.getTitle()
                        + "' to " + savedTask.getAssignedTo().getName(),
                project,
                savedTask
        );

        // Create in-app notification
        notificationService.createNotification(
                savedTask.getAssignedTo().getId(),
                "You have been assigned a new task: "
                        + savedTask.getTitle(),
                NotificationType.TASK_ASSIGNED
        );

        // Send task assignment email
        emailService.sendEmail(
                savedTask.getAssignedTo().getEmail(),
                "New Task Assigned - TaskFlow",
                "Hello " + savedTask.getAssignedTo().getName() + ",\n\n"
                        + "A new task has been assigned to you!\n\n"
                        + "----------------------------------------\n"
                        + "             TASK DETAILS\n"
                        + "----------------------------------------\n\n"
                        + "Task:       " + savedTask.getTitle() + "\n"
                        + "Project:    " + savedTask.getProject().getName() + "\n"
                        + "Priority:   " + savedTask.getPriority() + "\n"
                        + "Due Date:   " + savedTask.getDueDate() + "\n"
                        + "Status:     " + savedTask.getStatus() + "\n\n"
                        + "----------------------------------------\n\n"
                        + "Please log in to TaskFlow to view the complete\n"
                        + "task details and start working on it.\n\n"
                        + "Stay organized and keep your progress updated!\n\n"
                        + "Best regards,\n"
                        + "TaskFlow Team"
        );

        return mapToResponse(savedTask);
    }

    // Get all tasks based on current user's role
    @Transactional(readOnly = true)
    public List<TaskResponseDTO> getAllTasks() {

        String role = getCurrentRole();
        Long currentUserId = getCurrentUserId();

        // ADMIN can see all tasks
        if ("ADMIN".equals(role)) {

            return taskRepository.findAll()
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        // PROJECT_MANAGER can see tasks in projects they created
        if ("PROJECT_MANAGER".equals(role)) {

            List<Long> projectIds = projectRepository
                    .findProjectsForManager(currentUserId)
                    .stream()
                    .map(Project::getId)
                    .toList();

            if (projectIds.isEmpty()) {
                return List.of();
            }

            return taskRepository.findByProject_IdIn(projectIds)
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        // MEMBER can see only personally assigned tasks
        if ("MEMBER".equals(role)) {

            return taskRepository.findByAssignedTo_Id(currentUserId)
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        throw new AccessDeniedException(
                "You are not allowed to view tasks");
    }

    // Get task by ID
    @Transactional(readOnly = true)
    public TaskResponseDTO getTaskById(Long id) {

        Task task = taskRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Task not found with id: " + id));

        checkProjectViewAccess(task.getProject());

        // Members can view only their assigned tasks
        if ("MEMBER".equals(getCurrentRole())
                && !task.getAssignedTo().getId().equals(getCurrentUserId())) {
            throw new AccessDeniedException(
                    "You can only view tasks assigned to you");
        }

        return mapToResponse(task);
    }

    // Get tasks by project ID
    @Transactional(readOnly = true)
    public List<TaskResponseDTO> getTasksByProject(Long projectId) {

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Project not found with id: " + projectId));

        checkProjectViewAccess(project);

        List<Task> tasks = taskRepository.findByProject_Id(projectId);

        if ("MEMBER".equals(getCurrentRole())) {
            Long currentUserId = getCurrentUserId();

            tasks = tasks.stream()
                    .filter(task ->
                            task.getAssignedTo().getId().equals(currentUserId))
                    .toList();
        }

        return tasks.stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get tasks assigned to a user
    @Transactional(readOnly = true)
    public List<TaskResponseDTO> getTasksByUser(Long userId) {

        String role = getCurrentRole();
        Long currentUserId = getCurrentUserId();

        if ("MEMBER".equals(role) && !currentUserId.equals(userId)) {
            throw new AccessDeniedException(
                    "You can only view your own assigned tasks");
        }

        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException(
                    "User not found with id: " + userId);
        }

        List<Task> tasks = taskRepository.findByAssignedTo_Id(userId);

        if ("PROJECT_MANAGER".equals(role)) {

            List<Long> accessibleProjectIds = projectRepository
                    .findProjectsForManager(currentUserId)
                    .stream()
                    .map(Project::getId)
                    .toList();

            tasks = tasks.stream()
                    .filter(task ->
                            accessibleProjectIds.contains(
                                    task.getProject().getId()))
                    .toList();
        }

        return tasks.stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Update a task
    @Transactional
    public TaskResponseDTO updateTask(
            Long id, TaskUpdateRequestDTO request) {

        Task task = taskRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Task not found with id: " + id));

        TaskStatus previousStatus = task.getStatus();
        String previousTitle = task.getTitle();
        String previousDescription = task.getDescription();
        TaskPriority previousPriority = task.getPriority();
        var previousDueDate = task.getDueDate();
        User previousAssignee = task.getAssignedTo();

        String role = getCurrentRole();

        if ("MEMBER".equals(role)) {

            if (!task.getAssignedTo().getId().equals(getCurrentUserId())) {
                throw new AccessDeniedException(
                        "You can only update tasks assigned to you");
            }

            // Members can change only task status.
            task.setStatus(request.getStatus());

        } else {

            // ADMIN can manage all tasks.
            // PROJECT_MANAGER can manage only tasks in their own projects.
            checkProjectManagementAccess(task.getProject());

            task.setTitle(request.getTitle());
            task.setDescription(request.getDescription());
            task.setStatus(request.getStatus());
            task.setPriority(request.getPriority());
            task.setDueDate(request.getDueDate());

            // Reassign only when a different assignee ID is provided.
            if (request.getAssignedToUserId() != null
                    && !request.getAssignedToUserId()
                    .equals(previousAssignee.getId())) {

                User newAssignee = userRepository
                        .findById(request.getAssignedToUserId())
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "User not found with id: "
                                                + request.getAssignedToUserId()));

                // Enforce project membership before assigning the task.
                if (!projectMemberRepository.existsByProject_IdAndUser_Id(
                        task.getProject().getId(), newAssignee.getId())) {
                    throw new IllegalArgumentException(
                            "Assigned user must be a member of the project");
                }

                task.setAssignedTo(newAssignee);
            }
        }

        // Save the task after applying changes.
        Task updatedTask = taskRepository.save(task);

        // Record task detail changes.
        List<String> changes = new ArrayList<>();

        if (!Objects.equals(previousTitle, updatedTask.getTitle())) {
            changes.add("Title changed from '" + previousTitle
                    + "' to '" + updatedTask.getTitle() + "'");
        }

        if (!Objects.equals(previousDescription,
                updatedTask.getDescription())) {
            changes.add("Description updated");
        }

        if (previousPriority != updatedTask.getPriority()) {
            changes.add("Priority changed from " + previousPriority
                    + " to " + updatedTask.getPriority());
        }

        if (!Objects.equals(previousDueDate, updatedTask.getDueDate())) {
            changes.add("Due date changed from " + previousDueDate
                    + " to " + updatedTask.getDueDate());
        }

        if (!changes.isEmpty()) {
            activityLogService.logActivity(
                    "TASK_UPDATED",
                    String.join("; ", changes),
                    updatedTask.getProject(),
                    updatedTask
            );
        }

        if (previousStatus != updatedTask.getStatus()) {

            activityLogService.logActivity(
                    "TASK_STATUS_CHANGED",
                    "Changed status of task '" + updatedTask.getTitle()
                            + "' from " + previousStatus
                            + " to " + updatedTask.getStatus(),
                    updatedTask.getProject(),
                    updatedTask
            );

            // Notify the assignee only when an ADMIN or PROJECT_MANAGER
            // changes the task status. A MEMBER changing their own status
            // should not receive a notification or email about their action.
            if (!"MEMBER".equals(role)) {

                notificationService.createNotification(
                        updatedTask.getAssignedTo().getId(),
                        "Your task " + updatedTask.getTitle()
                                + " status has changed to "
                                + updatedTask.getStatus(),
                        NotificationType.TASK_STATUS_CHANGED
                );

                emailService.sendEmail(
                        updatedTask.getAssignedTo().getEmail(),
                        "Task Status Updated - TaskFlow",
                        "Hello " + updatedTask.getAssignedTo().getName() + ",\\n\\n"
                                + "The status of your task has been updated.\\n\\n"
                                + "Task: " + updatedTask.getTitle() + "\\n"
                                + "Project: " + updatedTask.getProject().getName() + "\\n"
                                + "New Status: " + updatedTask.getStatus() + "\\n"
                                + "Priority: " + updatedTask.getPriority() + "\\n"
                                + "Due Date: " + updatedTask.getDueDate() + "\\n\\n"
                                + "Best regards,\\nTaskFlow Team"
                );
            }
        }

        if (!previousAssignee.getId()
                .equals(updatedTask.getAssignedTo().getId())) {

            User newAssignee = updatedTask.getAssignedTo();

            activityLogService.logActivity(
                    "TASK_ASSIGNED",
                    "Reassigned task '" + updatedTask.getTitle()
                            + "' from " + previousAssignee.getName()
                            + " to " + newAssignee.getName(),
                    updatedTask.getProject(),
                    updatedTask
            );

            notificationService.createNotification(
                    newAssignee.getId(),
                    "A task has been assigned to you: "
                            + updatedTask.getTitle(),
                    NotificationType.TASK_ASSIGNED
            );

            emailService.sendEmail(
                    newAssignee.getEmail(),
                    "Task Assigned - TaskFlow",
                    "Hello " + newAssignee.getName() + ",\n\n"
                            + "A task has been assigned to you.\n\n"
                            + "Task: " + updatedTask.getTitle() + "\n"
                            + "Project: " + updatedTask.getProject().getName() + "\n"
                            + "Priority: " + updatedTask.getPriority() + "\n"
                            + "Due Date: " + updatedTask.getDueDate() + "\n\n"
                            + "Best regards,\nTaskFlow Team"
            );
        }

        return mapToResponse(updatedTask);
    }

    // Delete a task
    @Transactional
    public void deleteTask(Long id) {

        Task task = taskRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Task not found with id: " + id));

        checkProjectManagementAccess(task.getProject());

        String taskTitle = task.getTitle();
        Project project = task.getProject();

        // Find previous activity records associated with this task.
        List<ActivityLog> previousLogs =
                activityLogRepository.findByTask_Id(id);

        // Clear task references to preserve audit history.
        previousLogs.forEach(log -> log.setTask(null));

        activityLogRepository.saveAll(previousLogs);

        // Record task deletion.
        activityLogService.logActivity(
                "TASK_DELETED",
                "Deleted task: " + taskTitle
                        + " from project: " + project.getName(),
                project,
                null
        );

        taskRepository.delete(task);
    }

    // Create pagination request
    private Pageable createPageable(int page, int size) {

        if (page < 0 || size <= 0) {
            throw new IllegalArgumentException(
                    "Page must be 0 or greater and size must be greater than 0");
        }

        return PageRequest.of(
                page,
                size,
                Sort.by("id").descending()
        );
    }

    // Get all tasks with pagination (ADMIN only)
    @Transactional(readOnly = true)
    public Page<TaskResponseDTO> getAllTasksWithPagination(
            int page, int size) {

        if (!"ADMIN".equals(getCurrentRole())) {
            throw new AccessDeniedException(
                    "Only administrators can view all tasks");
        }

        return taskRepository.findAll(createPageable(page, size))
                .map(this::mapToResponse);
    }

    // Get tasks by status
    @Transactional(readOnly = true)
    public Page<TaskResponseDTO> getTasksByStatus(
            TaskStatus status, int page, int size) {

        String role = getCurrentRole();
        Pageable pageable = createPageable(page, size);

        if ("ADMIN".equals(role)) {
            return taskRepository.findByStatus(status, pageable)
                    .map(this::mapToResponse);
        }

        if ("PROJECT_MANAGER".equals(role)) {
            return taskRepository
                    .findByProject_CreatedBy_IdAndStatus(
                            getCurrentUserId(), status, pageable)
                    .map(this::mapToResponse);
        }

        throw new AccessDeniedException(
                "You are not allowed to search all tasks");
    }

    // Get tasks by priority
    @Transactional(readOnly = true)
    public Page<TaskResponseDTO> getTasksByPriority(
            TaskPriority priority, int page, int size) {

        String role = getCurrentRole();
        Pageable pageable = createPageable(page, size);

        if ("ADMIN".equals(role)) {
            return taskRepository.findByPriority(priority, pageable)
                    .map(this::mapToResponse);
        }

        if ("PROJECT_MANAGER".equals(role)) {
            return taskRepository
                    .findByProject_CreatedBy_IdAndPriority(
                            getCurrentUserId(), priority, pageable)
                    .map(this::mapToResponse);
        }

        throw new AccessDeniedException(
                "You are not allowed to search all tasks");
    }

    // Search tasks by title
    @Transactional(readOnly = true)
    public Page<TaskResponseDTO> searchTasksByTitle(
            String title, int page, int size) {

        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException(
                    "Search title cannot be empty");
        }

        String role = getCurrentRole();
        Pageable pageable = createPageable(page, size);

        if ("ADMIN".equals(role)) {
            return taskRepository
                    .findByTitleContainingIgnoreCase(title.trim(), pageable)
                    .map(this::mapToResponse);
        }

        if ("PROJECT_MANAGER".equals(role)) {
            return taskRepository
                    .findByProject_CreatedBy_IdAndTitleContainingIgnoreCase(
                            getCurrentUserId(), title.trim(), pageable)
                    .map(this::mapToResponse);
        }

        throw new AccessDeniedException(
                "You are not allowed to search all tasks");
    }

    // Search and filter tasks
    @Transactional(readOnly = true)
    public Page<TaskResponseDTO> searchAndFilterTasks(
            String title,
            TaskStatus status,
            TaskPriority priority,
            int page,
            int size) {

        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException(
                    "Search title cannot be empty");
        }

        String role = getCurrentRole();
        Pageable pageable = createPageable(page, size);

        if ("ADMIN".equals(role)) {
            return taskRepository
                    .findByTitleContainingIgnoreCaseAndStatusAndPriority(
                            title.trim(), status, priority, pageable)
                    .map(this::mapToResponse);
        }

        if ("PROJECT_MANAGER".equals(role)) {
            return taskRepository
                    .findByProject_CreatedBy_IdAndTitleContainingIgnoreCaseAndStatusAndPriority(
                            getCurrentUserId(),
                            title.trim(),
                            status,
                            priority,
                            pageable)
                    .map(this::mapToResponse);
        }

        throw new AccessDeniedException(
                "You are not allowed to search all tasks");
    }
}
