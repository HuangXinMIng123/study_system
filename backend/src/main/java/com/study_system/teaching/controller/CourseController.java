package com.study_system.teaching.controller;

import com.study_system.common.Result;
import com.study_system.teaching.dto.CourseDashboardDTO;
import com.study_system.teaching.dto.CourseDTO;
import com.study_system.teaching.dto.CreateCourseRequest;
import com.study_system.teaching.dto.UpdateCourseRequest;
import com.study_system.teaching.entity.Student;
import com.study_system.teaching.service.CourseService;
import com.study_system.security.ResourceAuthorizationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 教师端课程管理接口，统一返回 Result 响应体
 */
@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
@Slf4j
public class CourseController {

    private final CourseService courseService;
    private final ResourceAuthorizationService resourceAuthorizationService;

    @GetMapping
    public Result<List<CourseDTO>> getCourses(
            @RequestParam(value = "teacherId", required = false) Long teacherId,
            @RequestParam(value = "term", required = false) String term) {
        try {
            List<CourseDTO> courses = (teacherId != null)
                    ? courseService.getTeacherCourses(teacherId, term)
                    : courseService.getAllCourses();
            return Result.ok(courses);
        } catch (Exception e) {
            log.error("获取课程列表失败", e);
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping
    public Result<CourseDTO> createCourse(@Valid @RequestBody CreateCourseRequest request) {
        try {
            resourceAuthorizationService.assertTeacherOrAdmin(request.getTeacherId());
            CourseDTO course = courseService.createCourse(request);
            return Result.ok(course);
        } catch (Exception e) {
            log.error("创建课程失败: {}", e.getMessage());
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/{id}")
    public Result<CourseDTO> getCourseById(@PathVariable Long id) {
        try {
            CourseDTO course = courseService.getCourseById(id);
            return Result.ok(course);
        } catch (Exception e) {
            log.error("获取课程详情失败", e);
            return Result.fail(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public Result<CourseDTO> updateCourse(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCourseRequest request) {
        try {
            resourceAuthorizationService.assertCourseOwnerOrAdmin(id);
            CourseDTO course = courseService.updateCourse(id, request);
            return Result.ok(course);
        } catch (Exception e) {
            log.error("更新课程失败", e);
            return Result.fail(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public Result<Void> deleteCourse(@PathVariable Long id) {
        try {
            resourceAuthorizationService.assertCourseOwnerOrAdmin(id);
            courseService.deleteCourse(id);
            return Result.ok();
        } catch (Exception e) {
            log.error("删除课程失败", e);
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/{courseId}/dashboard")
    public Result<CourseDashboardDTO> getCourseDashboard(@PathVariable Long courseId) {
        try {
            resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
            CourseDashboardDTO dashboard = courseService.getCourseDashboard(courseId);
            return Result.ok(dashboard);
        } catch (Exception e) {
            log.error("获取课程统计失败", e);
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/{courseId}/students")
    public Result<List<Student>> getCourseStudents(@PathVariable Long courseId) {
        try {
            resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
            List<Student> students = courseService.getCourseStudents(courseId);
            return Result.ok(students);
        } catch (Exception e) {
            log.error("获取课程学生名单失败", e);
            return Result.fail(e.getMessage());
        }
    }
}
