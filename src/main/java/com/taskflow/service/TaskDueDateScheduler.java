package com.taskflow.service;

import com.taskflow.entity.NotificationType;
import com.taskflow.entity.Task;
import com.taskflow.entity.TaskStatus;
import com.taskflow.repository.NotificationRepository;
import com.taskflow.repository.TaskRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class TaskDueDateScheduler {

    private final TaskRepository taskRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    public TaskDueDateScheduler(
            TaskRepository taskRepository,
            NotificationRepository notificationRepository,
            NotificationService notificationService) {

        this.taskRepository = taskRepository;
        this.notificationRepository = notificationRepository;
        this.notificationService = notificationService;
    }

    // Run every day at 9 AM Indian time
    @Scheduled(cron = "0 0 9 * * *", zone = "Asia/Kolkata")
    public void checkTaskDueDates() {

        LocalDate today = LocalDate.now();

        sendDueSoonNotifications(today);
        sendOverdueNotifications(today);
    }

    // Notify users one day before the deadline
    private void sendDueSoonNotifications(LocalDate today) {

        LocalDate tomorrow = today.plusDays(1);

        List<Task> tasks = taskRepository
                .findByDueDateAndStatusNot(
                        tomorrow,
                        TaskStatus.COMPLETED
                );

        for (Task task : tasks) {

            Long userId = task.getAssignedTo().getId();

            String message = "Reminder: Task '" + task.getTitle()
                    + "' (Task #" + task.getId()
                    + ") is due tomorrow, " + tomorrow + ".";

            boolean alreadyExists = notificationRepository
                    .existsByRecipient_IdAndTypeAndMessage(
                            userId,
                            NotificationType.TASK_DUE_SOON,
                            message
                    );

            if (!alreadyExists) {

                notificationService.createNotification(
                        userId,
                        message,
                        NotificationType.TASK_DUE_SOON
                );
            }
        }
    }

    // Notify users about overdue tasks
    private void sendOverdueNotifications(LocalDate today) {

        List<Task> tasks = taskRepository
                .findByDueDateBeforeAndStatusNot(
                        today,
                        TaskStatus.COMPLETED
                );

        for (Task task : tasks) {

            Long userId = task.getAssignedTo().getId();

            String message = "Overdue: Task '" + task.getTitle()
                    + "' (Task #" + task.getId()
                    + ") was due on " + task.getDueDate() + ".";

            boolean alreadyExists = notificationRepository
                    .existsByRecipient_IdAndTypeAndMessage(
                            userId,
                            NotificationType.TASK_OVERDUE,
                            message
                    );

            if (!alreadyExists) {

                notificationService.createNotification(
                        userId,
                        message,
                        NotificationType.TASK_OVERDUE
                );
            }
        }
    }
}