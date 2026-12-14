package com.study_system.security;

import com.study_system.teaching.entity.Course;
import com.study_system.teaching.exception.ResourceNotFoundException;
import com.study_system.teaching.repository.CourseRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/**
 * 教学资源归属权限校验服务：校验当前操作教师是否拥有目标课程管理权限
 */
@Service
public class ResourceAuthorizationService {

    private final CourseRepository courseRepository;

    public ResourceAuthorizationService(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    public void assertTeacherOrAdmin(Long teacherId) {
        AuthUser user = currentUser();
        if (user == null) {
            throw new AccessDeniedException("未登录或会话已过期");
        }
        if (isAdmin(user)) {
            return;
        }
        if (teacherId != null && teacherId.equals(user.getUserId())) {
            return;
        }
        throw new AccessDeniedException("无权访问其他教师的数据");
    }

    public void assertCourseOwnerOrAdmin(Long courseId) {
        AuthUser user = currentUser();
        if (user == null) {
            throw new AccessDeniedException("未登录或会话已过期");
        }
        if (isAdmin(user)) {
            return;
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("课程不存在: " + courseId));

        if (course.getTeacherId() != null && course.getTeacherId().equals(user.getUserId())) {
            return;
        }
        throw new AccessDeniedException("无权操作非本人讲授的课程");
    }

    private static boolean isAdmin(AuthUser user) {
        return user.getRole() != null && user.getRole().equalsIgnoreCase("ADMIN");
    }

    private static AuthUser currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof AuthUser authUser) {
            return authUser;
        }
        return null;
    }
}
