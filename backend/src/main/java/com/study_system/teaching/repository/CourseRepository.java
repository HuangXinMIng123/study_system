package com.study_system.teaching.repository;

import com.study_system.teaching.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 课程Repository
 */
@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {
    
    /**
     * 根据教师ID查询课程列表
     */
    List<Course> findByTeacherId(Long teacherId);
    
    /**
     * 根据学期查询课程列表
     */
    List<Course> findBySemester(String semester);
    
    /**
     * 根据教师ID和学期查询课程列表
     */
    List<Course> findByTeacherIdAndSemester(Long teacherId, String semester);
    
    /**
     * 统计课程的学生人数
     */
    @Query("SELECT COUNT(cs) FROM CourseStudent cs WHERE cs.course.id = :courseId")
    Long countStudentsByCourseId(@Param("courseId") Long courseId);
    
    /**
     * 统计课程的总作业数
     */
    @Query("SELECT COUNT(h) FROM Homework h WHERE h.courseId = :courseId")
    Long countHomeworkByCourseId(@Param("courseId") Long courseId);
}
