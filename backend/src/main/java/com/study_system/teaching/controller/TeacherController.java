package com.study_system.teaching.controller;

import com.study_system.teaching.dto.CourseDTO;
import com.study_system.teaching.service.CourseService;
import com.study_system.security.ResourceAuthorizationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 教师控制器
 * 提供教师相关的REST API接口
 */
@RestController
@RequestMapping("/api/teachers")
@RequiredArgsConstructor
@Slf4j
public class TeacherController {

    private final CourseService courseService;
    private final ResourceAuthorizationService resourceAuthorizationService;

    /**
     * 获取教师的课程列表
     * GET /api/teachers/{teacherId}/courses
     * 
     * @param teacherId 教师ID
     * @param term      学期（可选）
     * @return 课程列表
     */
    @GetMapping("/{teacherId}/courses")
    public ResponseEntity<List<CourseDTO>> getTeacherCourses(
            @PathVariable Long teacherId,
            @RequestParam(required = false) String term) {
        log.info("获取教师课程: teacherId={}, term={}", teacherId, term);
        resourceAuthorizationService.assertTeacherOrAdmin(teacherId);
        List<CourseDTO> courses = courseService.getTeacherCourses(teacherId, term);
        return ResponseEntity.ok(courses);
    }
}
