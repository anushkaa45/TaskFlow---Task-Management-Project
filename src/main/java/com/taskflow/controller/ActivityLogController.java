package com.taskflow.controller;

import com.taskflow.dto.response.ActivityLogResponseDTO;
import com.taskflow.service.ActivityLogService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activity-logs")
public class ActivityLogController {

    private final ActivityLogService activityLogService;

    public ActivityLogController(
            ActivityLogService activityLogService) {

        this.activityLogService = activityLogService;
    }

    // Get all activity logs accessible to the logged-in user
    @GetMapping
    public ResponseEntity<List<ActivityLogResponseDTO>>
    getAllActivities() {

        return ResponseEntity.ok(
                activityLogService.getAllActivities()
        );
    }

    // Get activities performed by a particular user
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ActivityLogResponseDTO>>
    getUserActivities(@PathVariable Long userId) {

        return ResponseEntity.ok(
                activityLogService.getUserActivities(userId)
        );
    }

    // Get activity logs for a particular project
    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<ActivityLogResponseDTO>>
    getProjectActivities(@PathVariable Long projectId) {

        return ResponseEntity.ok(
                activityLogService.getProjectActivities(projectId)
        );
    }

    // Get activity logs for a particular task
    @GetMapping("/task/{taskId}")
    public ResponseEntity<List<ActivityLogResponseDTO>>
    getTaskActivities(@PathVariable Long taskId) {

        return ResponseEntity.ok(
                activityLogService.getTaskActivities(taskId)
        );
    }
}