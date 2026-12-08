package com.team10.recipes.repository;

import com.team10.recipes.model.Report;
import com.team10.recipes.model.ReportStatus;
import com.team10.recipes.model.ReportTargetType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, Long> {

    List<Report> findByReporter_IdOrderByCreatedAtDesc(Long reporterId);

    @Query("""
            SELECT COUNT(r) > 0 FROM Report r
            WHERE r.reporter.id = :reporterId
              AND r.targetType = :type
              AND r.status = :status
              AND (r.targetRecipeId = :targetId OR r.targetCommentId = :targetId OR r.targetPhotoId = :targetId)
            """)
    boolean existsActive(@Param("reporterId") Long reporterId,
                         @Param("type") ReportTargetType type,
                         @Param("targetId") Long targetId,
                         @Param("status") ReportStatus status);

    @Query(value = "SELECT EXISTS (SELECT 1 FROM comments WHERE id = :id AND NOT is_removed)", nativeQuery = true)
    boolean commentExists(@Param("id") Long id);

    @Query(value = "SELECT EXISTS (SELECT 1 FROM photos WHERE id = :id AND NOT is_removed)", nativeQuery = true)
    boolean photoExists(@Param("id") Long id);
}