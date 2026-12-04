
package com.taskflow.repository;

import com.taskflow.entity.TaskComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskCommentRepository
        extends JpaRepository<TaskComment, Long> {

    // Get all comments belonging to a particular task
    List<TaskComment> findByTask_IdOrderByCreatedAtDesc(Long taskId);
    // Get all comments written by a particular user
    List<TaskComment> findByUser_Id(Long userId);

    // Count comments belonging to a particular task
    long countByTask_Id(Long taskId);
}
