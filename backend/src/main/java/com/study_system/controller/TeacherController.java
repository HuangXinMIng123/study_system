package com.study_system.controller;

import com.study_system.common.Result;
import com.study_system.dto.UserDTO;
import com.study_system.entity.SemesterConfig;
import com.study_system.entity.TeacherTask;
import com.study_system.teaching.entity.Course;
import com.study_system.teaching.entity.Homework;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.teaching.repository.HomeworkRepository;
import com.study_system.teaching.repository.HomeworkSubmissionRepository;
import com.study_system.security.AuthUser;
import com.study_system.service.SemesterService;
import com.study_system.service.TeacherTaskService;
import com.study_system.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 教师工作台业务接口：提供教师信息、学期配置、今日课程、待办任务与作业提交统计
 */
@RestController("mainTeacherController")
@RequestMapping("/api/teacher")
public class TeacherController {

    @Autowired
    private SemesterService semesterService;

    @Autowired
    private TeacherTaskService taskService;

    @Autowired
    private UserService userService;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private HomeworkRepository homeworkRepository;

    @Autowired
    private HomeworkSubmissionRepository homeworkSubmissionRepository;

    private long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthUser authUser) {
            return authUser.getUserId();
        }
        throw new RuntimeException("未登录或凭证失效");
    }

    @GetMapping("/profile")
    public Result<UserDTO> getProfile() {
        try {
            UserDTO user = userService.getUserById(getCurrentUserId());
            return Result.ok(user);
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/semester")
    public Result<Map<String, Object>> getSemesterInfo() {
        try {
            return Result.ok(semesterService.getSemesterInfo(getCurrentUserId()));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping("/semester")
    public Result<SemesterConfig> saveSemester(@RequestBody SemesterConfig config) {
        try {
            config.setTeacherId(getCurrentUserId());
            return Result.ok(semesterService.saveSemester(config));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/today-courses")
    public Result<List<Map<String, Object>>> getTodayCourses() {
        try {
            return Result.ok(userService.getTodayCourses(getCurrentUserId()));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/tasks")
    public Result<List<TeacherTask>> getTasks() {
        try {
            return Result.ok(taskService.getTasksByTeacher(getCurrentUserId()));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping("/tasks")
    public Result<TeacherTask> createTask(@RequestBody TeacherTask task) {
        try {
            task.setTeacherId(getCurrentUserId());
            return Result.ok(taskService.createTask(task));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @PutMapping("/tasks/{id}")
    public Result<TeacherTask> updateTask(@PathVariable Long id, @RequestBody TeacherTask task) {
        try {
            return Result.ok(taskService.updateTask(id, task));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @PutMapping("/tasks/{id}/complete")
    public Result<TeacherTask> completeTask(@PathVariable Long id) {
        try {
            return Result.ok(taskService.completeTask(id));
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @DeleteMapping("/tasks/{id}")
    public Result<Void> deleteTask(@PathVariable Long id) {
        try {
            taskService.deleteTask(id);
            return Result.ok();
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    /**
     * 统计当前教师课程数、选课学生数、待批改提交数及整体作业提交率
     */
    @GetMapping("/stats")
    public Result<Map<String, Object>> getTeacherStats() {
        try {
            long userId = getCurrentUserId();
            List<Course> courses = courseRepository.findByTeacherId(userId);
            int totalCourses = courses.size();

            long totalStudents = 0;
            long pendingHomework = 0;
            long expectedTotalSubmissions = 0;
            long actualTotalSubmissions = 0;

            for (Course course : courses) {
                Long enrolled = courseRepository.countStudentsByCourseId(course.getId());
                long studentCount = enrolled != null ? enrolled : 0L;
                totalStudents += studentCount;

                List<Homework> homeworkList = homeworkRepository.findByCourseIdOrderByCreateTimeDesc(course.getId());
                expectedTotalSubmissions += studentCount * homeworkList.size();

                for (Homework hw : homeworkList) {
                    long totalSubmissions = homeworkSubmissionRepository.countByHomeworkId(hw.getId());
                    long gradedSubmissions = homeworkSubmissionRepository.countByHomeworkIdAndStatus(hw.getId(), "GRADED");
                    actualTotalSubmissions += totalSubmissions;
                    pendingHomework += Math.max(0L, totalSubmissions - gradedSubmissions);
                }
            }

            double submissionRate = expectedTotalSubmissions > 0
                    ? Math.min(100.0, Math.round((actualTotalSubmissions * 100.0 / expectedTotalSubmissions) * 10.0) / 10.0)
                    : 0.0;

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalCourses", totalCourses);
            stats.put("totalStudents", totalStudents);
            stats.put("pendingHomework", pendingHomework);
            stats.put("homeworkSubmissionRate", submissionRate);
            stats.put("averageAttendance", submissionRate);
            return Result.ok(stats);
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }
}
