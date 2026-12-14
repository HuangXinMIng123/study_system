package com.study_system.teaching.repository;

import com.study_system.teaching.entity.HomeworkSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * 作业提交Repository
 */
@Repository
public interface HomeworkSubmissionRepository extends JpaRepository<HomeworkSubmission, Long> {
    
    /**
     * 根据作业ID查找所有提交
     */
    List<HomeworkSubmission> findByHomeworkIdOrderBySubmitTimeDesc(Long homeworkId);
    
    /**
     * 根据学生ID查找所有提交
     */
    List<HomeworkSubmission> findByStudentIdOrderBySubmitTimeDesc(Long studentId);
    
    /**
     * 查找学生的特定作业提交
     */
    Optional<HomeworkSubmission> findByHomeworkIdAndStudentId(Long homeworkId, Long studentId);
    
    /**
     * 统计作业的提交数量
     */
    long countByHomeworkId(Long homeworkId);
    
    /**
     * 统计已批改的提交数量
     */
    long countByHomeworkIdAndStatus(Long homeworkId, String status);
    
    /**
     * 统计课程的总提交数
     */
    @Query("SELECT COUNT(hs) FROM HomeworkSubmission hs " +
           "JOIN Homework h ON hs.homeworkId = h.id " +
           "WHERE h.courseId = :courseId")
    Long countSubmissionsByCourseId(@Param("courseId") Long courseId);
}
