
package com.taskflow.repository;

import com.taskflow.entity.ProjectMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {

    // Check whether a user is already assigned to a project
    boolean existsByProject_IdAndUser_Id(Long projectId, Long userId);

    // Find all members of a particular project
    List<ProjectMember> findByProject_Id(Long projectId);

    // Find a specific member in a project
    Optional<ProjectMember> findByProject_IdAndUser_Id(
            Long projectId,
            Long userId
    );

    // Find project memberships for projects created by a manager
    List<ProjectMember> findByProject_CreatedBy_Id(Long managerId);

    // Count how many projects a user is assigned to
    long countByUser_Id(Long userId);
}
