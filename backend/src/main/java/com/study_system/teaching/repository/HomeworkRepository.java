package com.study_system.teaching.repository;

import com.study_system.teaching.entity.Homework;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 作业Repository
 */
@Repository
public interface HomeworkRepository extends JpaRepository<Homework, Long> {
    
    /**
     * 根据课程ID查找作业列表
     */
    List<Homework> findByCourseIdOrderByCreateTimeDesc(Long courseId);
    
    /**
     * 根据章节ID查找作业列表
     */
    List<Homework> findByChapterIdOrderByCreateTimeDesc(Long chapterId);
}
