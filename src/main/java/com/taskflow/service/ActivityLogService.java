
package com.taskflow.service;

import com.taskflow.dto.response.ActivityLogResponseDTO;
import com.taskflow.entity.ActivityLog;
import com.taskflow.entity.Project;
import com.taskflow.entity.Task;
import com.taskflow.entity.User;

import com.taskflow.exception.ResourceNotFoundException;

import com.taskflow.repository.ActivityLogRepository;
import com.taskflow.repository.ProjectRepository;
import com.taskflow.repository.ProjectMemberRepository;
import com.taskflow.repository.TaskRepository;
import com.taskflow.repository.UserRepository;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    private final AuthenticatedUserService authenticatedUserService;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public ActivityLogService(
            ActivityLogRepository activityLogRepository,
            AuthenticatedUserService authenticatedUserService,
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            UserRepository userRepository) {

        this.activityLogRepository = activityLogRepository;
        this.authenticatedUserService = authenticatedUserService;
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
    }

    // Record an activity
    @Transactional
    public void logActivity(
            String action,
            String description,
            Project project,
            Task task) {

        User currentUser = authenticatedUserService.getCurrentUser();

        ActivityLog activityLog = new ActivityLog();

        activityLog.setAction(action);
        activityLog.setDescription(description);
        activityLog.setPerformedBy(currentUser);
        activityLog.setProject(project);
        activityLog.setTask(task);

        activityLogRepository.save(activityLog);
    }

    // Get activities according to the current user's role
    @Transactional(readOnly = true)
    public List<ActivityLogResponseDTO> getAllActivities() {

        String role = authenticatedUserService.getCurrentUserRole();
        Long userId = authenticatedUserService.getCurrentUserId();

        // ADMIN can view all activities
        if ("ADMIN".equals(role)) {

            return activityLogRepository
                    .findAllByOrderByCreatedAtDesc()
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        // PROJECT_MANAGER can view activities in projects they created
        if ("PROJECT_MANAGER".equals(role)) {

            List<Long> projectIds = projectRepository
                    .findByCreatedBy_Id(userId)
                    .stream()
                    .map(Project::getId)
                    .toList();

            if (projectIds.isEmpty()) {
                return List.of();
            }

            return activityLogRepository
                    .findAllByOrderByCreatedAtDesc()
                    .stream()
                    .filter(log -> log.getProject() != null
                            && projectIds.contains(
                            log.getProject().getId()))
                    .map(this::mapToResponse)
                    .toList();
        }

        // MEMBER can view activities in projects they belong to
        if ("MEMBER".equals(role)) {

            return activityLogRepository
                    .findAllByOrderByCreatedAtDesc()
                    .stream()
                    .filter(log -> log.getProject() != null
                            && projectMemberRepository
                            .existsByProject_IdAndUser_Id(
                                    log.getProject().getId(),
                                    userId))
                    .map(this::mapToResponse)
                    .toList();
        }

        throw new AccessDeniedException(
                "You are not allowed to view activity logs");
    }

    // Get activities for a particular user
    @Transactional(readOnly = true)
    public List<ActivityLogResponseDTO> getUserActivities(
            Long targetUserId) {

        String role = authenticatedUserService.getCurrentUserRole();
        Long currentUserId =
                authenticatedUserService.getCurrentUserId();

        if (!userRepository.existsById(targetUserId)) {
            throw new ResourceNotFoundException(
                    "User not found with id: " + targetUserId);
        }

        List<ActivityLog> activities =
                activityLogRepository
                        .findByPerformedBy_IdOrderByCreatedAtDesc(
                                targetUserId);

        // ADMIN can view activities performed by any user
        if ("ADMIN".equals(role)) {

            return activities.stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        // PROJECT_MANAGER can view activities in their own projects
        if ("PROJECT_MANAGER".equals(role)) {

            List<Long> projectIds = projectRepository
                    .findByCreatedBy_Id(currentUserId)
                    .stream()
                    .map(Project::getId)
                    .toList();

            return activities.stream()
                    .filter(log -> log.getProject() != null
                            && projectIds.contains(
                            log.getProject().getId()))
                    .map(this::mapToResponse)
                    .toList();
        }

        // MEMBER can view activities in projects they belong to
        if ("MEMBER".equals(role)) {

            return activities.stream()
                    .filter(log -> log.getProject() != null
                            && projectMemberRepository
                            .existsByProject_IdAndUser_Id(
                                    log.getProject().getId(),
                                    currentUserId))
                    .map(this::mapToResponse)
                    .toList();
        }

        throw new AccessDeniedException(
                "You are not allowed to view user activities");
    }

    // Get activities for a particular project
    @Transactional(readOnly = true)
    public List<ActivityLogResponseDTO> getProjectActivities(
            Long projectId) {

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Project not found with id: " + projectId));

        checkProjectViewAccess(project);

        return activityLogRepository
                .findByProject_IdOrderByCreatedAtDesc(projectId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get activities for a particular task
    @Transactional(readOnly = true)
    public List<ActivityLogResponseDTO> getTaskActivities(
            Long taskId) {

        Task task = taskRepository.findById(taskId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Task not found with id: " + taskId));

        checkProjectViewAccess(task.getProject());

        // Members can view only activities of their assigned tasks
        if ("MEMBER".equals(
                authenticatedUserService.getCurrentUserRole())
                && !task.getAssignedTo().getId().equals(
                authenticatedUserService.getCurrentUserId())) {

            throw new AccessDeniedException(
                    "You can only view activities of tasks assigned to you");
        }

        return activityLogRepository
                .findByTask_IdOrderByCreatedAtDesc(taskId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Check project viewing permission
    private void checkProjectViewAccess(Project project) {

        String role = authenticatedUserService.getCurrentUserRole();
        Long userId = authenticatedUserService.getCurrentUserId();

        // ADMIN can view all projects
        if ("ADMIN".equals(role)) {
            return;
        }

        // PROJECT_MANAGER can view only projects they created
        if ("PROJECT_MANAGER".equals(role)
                && project.getCreatedBy().getId().equals(userId)) {
            return;
        }

        // MEMBER can view projects they belong to
        if ("MEMBER".equals(role)
                && projectMemberRepository
                .existsByProject_IdAndUser_Id(
                        project.getId(), userId)) {
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to view this project's activities");
    }

    // Convert ActivityLog entity into response DTO
    private ActivityLogResponseDTO mapToResponse(
            ActivityLog activityLog) {

        return new ActivityLogResponseDTO(
                activityLog.getId(),
                activityLog.getDescription(),
                activityLog.getAction(),
                activityLog.getPerformedBy().getName(),
                activityLog.getPerformedBy().getId(),

                activityLog.getProject() != null
                        ? activityLog.getProject().getId() : null,

                activityLog.getProject() != null
                        ? activityLog.getProject().getName() : null,

                activityLog.getTask() != null
                        ? activityLog.getTask().getId() : null,

                activityLog.getTask() != null
                        ? activityLog.getTask().getTitle() : null,

                activityLog.getCreatedAt()
        );
    }
}
