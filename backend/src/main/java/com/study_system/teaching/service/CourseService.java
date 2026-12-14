package com.study_system.teaching.service;

import com.study_system.teaching.dto.CourseDashboardDTO;
import com.study_system.teaching.dto.CourseDTO;
import com.study_system.teaching.dto.CreateCourseRequest;
import com.study_system.teaching.dto.UpdateCourseRequest;
import com.study_system.teaching.entity.Student;

import java.util.List;

/**
 * 课程管理核心服务接口
 */
public interface CourseService {

    List<CourseDTO> getAllCourses();

    List<CourseDTO> getTeacherCourses(Long teacherId, String term);

    CourseDashboardDTO getCourseDashboard(Long courseId);

    List<Student> getCourseStudents(Long courseId);

    CourseDTO createCourse(CreateCourseRequest request);

    CourseDTO getCourseById(Long courseId);

    CourseDTO updateCourse(Long courseId, UpdateCourseRequest request);

    void deleteCourse(Long courseId);
}
