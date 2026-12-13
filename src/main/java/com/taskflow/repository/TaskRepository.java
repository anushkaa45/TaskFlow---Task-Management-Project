
package com.taskflow.repository;

import com.taskflow.entity.Task;
import com.taskflow.entity.TaskPriority;
import com.taskflow.entity.TaskStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByProject_Id(Long projectId);

    List<Task> findByAssignedTo_Id(Long userId);

    List<Task> findByProject_IdAndStatus(Long projectId, TaskStatus status);

    Page<Task> findByStatus(TaskStatus status, Pageable pageable);

    Page<Task> findByPriority(TaskPriority priority, Pageable pageable);

    Page<Task> findByTitleContainingIgnoreCase(
            String title,
            Pageable pageable
    );

    Page<Task> findByTitleContainingIgnoreCaseAndStatusAndPriority(
            String title,
            TaskStatus status,
            TaskPriority priority,
            Pageable pageable
    );

    long countByStatus(TaskStatus status);

    long countByPriority(TaskPriority priority);

    long countByAssignedTo_Id(Long userId);

    long countByAssignedTo_IdAndStatus(
            Long userId,
            TaskStatus status
    );

    long countByAssignedTo_IdAndDueDateBeforeAndStatusNot(
            Long userId,
            LocalDate date,
            TaskStatus status
    );

    List<Task> findByAssignedTo_IdAndDueDateAfterAndStatusNotOrderByDueDateAsc(
            Long userId,
            LocalDate date,
            TaskStatus status
    );

    long countByProject_CreatedBy_Id(Long managerId);

    long countByProject_CreatedBy_IdAndStatus(
            Long managerId,
            TaskStatus status
    );

    long countByProject_CreatedBy_IdAndPriority(
            Long managerId,
            TaskPriority priority
    );

    long countByProject_CreatedBy_IdAndDueDateBeforeAndStatusNot(
            Long managerId,
            LocalDate date,
            TaskStatus status
    );

    List<Task> findByProject_CreatedBy_Id(Long managerId);

    Page<Task> findByProject_CreatedBy_IdAndTitleContainingIgnoreCaseAndStatusAndPriority(
            Long managerId,
            String title,
            TaskStatus status,
            TaskPriority priority,
            Pageable pageable
    );

    Page<Task> findByProject_CreatedBy_IdAndStatus(
            Long managerId,
            TaskStatus status,
            Pageable pageable
    );

    Page<Task> findByProject_CreatedBy_IdAndPriority(
            Long managerId,
            TaskPriority priority,
            Pageable pageable
    );

    Page<Task> findByProject_CreatedBy_IdAndTitleContainingIgnoreCase(
            Long managerId,
            String title,
            Pageable pageable
    );

    // Due-date reminder methods
    List<Task> findByDueDateAndStatusNot(
            LocalDate dueDate,
            TaskStatus status
    );

    List<Task> findByDueDateBeforeAndStatusNot(
            LocalDate date,
            TaskStatus status
    );

    // Count all overdue tasks across the system
    long countByDueDateBeforeAndStatusNot(
            LocalDate date,
            TaskStatus status
    );

    // Get all tasks belonging to manager's project IDs
    List<Task> findByProject_IdIn(Collection<Long> projectIds);

    // Count all tasks in manager's projects
    long countByProject_IdIn(Collection<Long> projectIds);

    // Count tasks by status
    long countByProject_IdInAndStatus(
            Collection<Long> projectIds,
            TaskStatus status
    );

    // Count high-priority tasks
    long countByProject_IdInAndPriority(
            Collection<Long> projectIds,
            TaskPriority priority
    );

    // Count overdue tasks excluding completed tasks
    long countByProject_IdInAndDueDateBeforeAndStatusNot(
            Collection<Long> projectIds,
            LocalDate date,
            TaskStatus status
    );

}
