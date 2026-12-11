package com.taskflow.repository;

import com.taskflow.entity.ActivityLog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ActivityLogRepository
        extends JpaRepository<ActivityLog, Long> {

    // Get all activities, newest first
    List<ActivityLog> findAllByOrderByCreatedAtDesc();

    // Get activities related to a particular project
    List<ActivityLog> findByProject_IdOrderByCreatedAtDesc(
            Long projectId
    );

    // Get activities performed by a particular user
    List<ActivityLog> findByPerformedBy_IdOrderByCreatedAtDesc(
            Long userId
    );

    // Get previous activity records associated with a task
    // Used when deleting a task to preserve activity history
    List<ActivityLog> findByTask_Id(Long taskId);

    // Get activities related to a particular task, newest first
    // Used for the Task Activity Timeline
    List<ActivityLog> findByTask_IdOrderByCreatedAtDesc(
            Long taskId
    );
}