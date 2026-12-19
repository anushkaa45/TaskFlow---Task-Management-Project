
package com.taskflow.repository;

import com.taskflow.entity.Project;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    // Count projects created by a user
    long countByCreatedBy_Id(Long userId);

    // Find projects created by a user
    List<Project> findByCreatedBy_Id(Long userId);

    // Find only projects created by the project manager
    @Query("""
        SELECT p
        FROM Project p
        WHERE p.createdBy.id = :managerId
        """)
    List<Project> findProjectsForManager(
            @Param("managerId") Long managerId
    );
}
