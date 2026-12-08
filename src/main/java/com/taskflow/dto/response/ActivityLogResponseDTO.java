
package com.taskflow.dto.response;

import java.time.LocalDateTime;

public class ActivityLogResponseDTO {

    private Long id;
    private String description;
    private String action;
    private String performedByName;
    private Long performedById;
    private Long projectId;
    private String projectName;
    private Long taskId;
    private String taskTitle;
    private LocalDateTime createdAt;

    public ActivityLogResponseDTO(
            Long id,
            String description,
            String action,
            String performedByName,
            Long performedById,
            Long projectId,
            String projectName,
            Long taskId,
            String taskTitle,
            LocalDateTime createdAt) {

        this.id = id;
        this.description = description;
        this.action = action;
        this.performedByName = performedByName;
        this.performedById = performedById;
        this.projectId = projectId;
        this.projectName = projectName;
        this.taskId = taskId;
        this.taskTitle = taskTitle;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getDescription() {
        return description;
    }

    public String getAction() {
        return action;
    }

    public String getPerformedByName() {
        return performedByName;
    }

    public Long getPerformedById() {
        return performedById;
    }

    public Long getProjectId() {
        return projectId;
    }

    public String getProjectName() {
        return projectName;
    }

    public Long getTaskId() {
        return taskId;
    }

    public String getTaskTitle() {
        return taskTitle;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
