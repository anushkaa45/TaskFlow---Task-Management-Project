package com.taskflow.repository;

import com.taskflow.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {

    // Fetch all comments for a task
    List<Comment> findByTask_Id(Long taskId);

    // Fetch comments for a task, newest first
    List<Comment> findByTask_IdOrderByCreatedAtDesc(Long taskId);

    // Fetch comments written by a user
    List<Comment> findByUser_Id(Long userId);
}