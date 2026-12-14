package com.study_system.repository;

import com.study_system.entity.TeacherTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TeacherTaskRepository extends JpaRepository<TeacherTask, Long> {

    List<TeacherTask> findByTeacherIdOrderByCreateTimeDesc(Long teacherId);

    List<TeacherTask> findByTeacherIdAndStatusOrderByCreateTimeDesc(Long teacherId, String status);
}
