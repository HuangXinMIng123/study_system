package com.study_system.controller;

import com.study_system.common.Result;
import com.study_system.entity.User;
import com.study_system.teaching.dto.HomeworkSubmissionDTO;
import com.study_system.teaching.entity.Course;
import com.study_system.teaching.entity.Homework;
import com.study_system.teaching.entity.HomeworkSubmission;
import com.study_system.teaching.entity.Student;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.teaching.repository.HomeworkRepository;
import com.study_system.teaching.repository.HomeworkSubmissionRepository;
import com.study_system.teaching.repository.StudentRepository;
import com.study_system.teaching.service.HomeworkService;
import com.study_system.teaching.service.StudentService;
import com.study_system.repository.UserRepository;
import com.study_system.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * 学生端核心业务控制器：直接基于教师端核心表 (course / course_student / homework / homework_submission)
 * 提供选课退课、课程列表、待办作业、在线作答提交、成绩反馈与个人档案聚合服务
 */
@RestController
@RequestMapping("/api/student")
@RequiredArgsConstructor
public class StudentApiController {

    private static final DateTimeFormatter DATE_TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final HomeworkRepository homeworkRepository;
    private final HomeworkSubmissionRepository submissionRepository;
    private final StudentService studentService;
    private final HomeworkService homeworkService;

    /**
     * 获取学生课程列表（默认返回全部已发布课程并附带当前学生选课状态，支持 scope=enrolled 仅看已选课程）
     */
    @GetMapping("/courses")
    @Transactional(readOnly = true)
    public Result<List<Map<String, Object>>> getCourses(
            @RequestParam(required = false, defaultValue = "all") String scope) {
        try {
            Student student = resolveOrCreateCurrentStudent();
            List<Course> allCourses = courseRepository.findAll();
            List<Map<String, Object>> result = new ArrayList<>();

            for (Course course : allCourses) {
                if ("ARCHIVED".equalsIgnoreCase(course.getStatus()) || "DRAFT".equalsIgnoreCase(course.getStatus())) {
                    continue;
                }
                boolean enrolled = isStudentEnrolled(course, student.getStudentId());
                if ("enrolled".equalsIgnoreCase(scope) && !enrolled) {
                    continue;
                }
                result.add(buildCourseItem(course, student, enrolled));
            }
            return Result.ok(result);
        } catch (Exception e) {
            return Result.fail("获取课程列表失败: " + e.getMessage());
        }
    }

    /**
     * 学生自主选课：写入 course_student 核心关联表
     */
    @PostMapping("/courses/{courseId}/enroll")
    @Transactional
    public Result<Map<String, Object>> enrollCourse(@PathVariable Long courseId) {
        try {
            Student student = resolveOrCreateCurrentStudent();
            Course course = courseRepository.findById(courseId)
                    .orElseThrow(() -> new IllegalArgumentException("课程不存在: " + courseId));
            if ("ARCHIVED".equalsIgnoreCase(course.getStatus())) {
                return Result.fail("该课程已结课归档，无法选课");
            }
            if ("DRAFT".equalsIgnoreCase(course.getStatus())) {
                return Result.fail("该课程尚未发布，暂不可选课");
            }
            if (!isStudentEnrolled(course, student.getStudentId())) {
                studentService.addStudentToCourse(courseId, student.getId());
            }
            return Result.ok(Map.of("courseId", courseId, "enrolled", true));
        } catch (Exception e) {
            return Result.fail("选课失败: " + e.getMessage());
        }
    }

    /**
     * 学生自主退课：从 course_student 移除选课记录
     */
    @DeleteMapping("/courses/{courseId}/enroll")
    @Transactional
    public Result<Map<String, Object>> dropCourse(@PathVariable Long courseId) {
        try {
            Student student = resolveOrCreateCurrentStudent();
            studentService.removeStudentFromCourse(courseId, student.getId());
            return Result.ok(Map.of("courseId", courseId, "enrolled", false));
        } catch (Exception e) {
            return Result.fail("退课失败: " + e.getMessage());
        }
    }

    /**
     * 获取当前学生已选课程的待办任务（由未提交作业动态生成）
     */
    @GetMapping("/todos")
    @Transactional(readOnly = true)
    public Result<List<Map<String, Object>>> getTodos() {
        try {
            Student student = resolveOrCreateCurrentStudent();
            List<Course> enrolledCourses = getEnrolledCourses(student.getStudentId());
            List<Map<String, Object>> todos = new ArrayList<>();
            LocalDateTime now = LocalDateTime.now();

            for (Course course : enrolledCourses) {
                List<Homework> homeworks = homeworkRepository.findByCourseIdOrderByCreateTimeDesc(course.getId());
                for (Homework hw : homeworks) {
                    if ("DRAFT".equalsIgnoreCase(hw.getStatus())) {
                        continue;
                    }
                    Optional<HomeworkSubmission> sub = submissionRepository.findByHomeworkIdAndStudentId(hw.getId(), student.getId());
                    if (sub.isPresent()) {
                        continue;
                    }
                    boolean urgent = hw.getDeadline() != null
                            && hw.getDeadline().isAfter(now)
                            && Duration.between(now, hw.getDeadline()).toHours() <= 72;

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", hw.getId());
                    item.put("title", hw.getTitle());
                    item.put("subtitle", course.getName());
                    item.put("deadline", hw.getDeadline() != null ? hw.getDeadline().format(DATE_TIME_FMT) : "近期截止");
                    item.put("urgent", urgent);
                    item.put("completed", false);
                    item.put("courseId", course.getId());
                    todos.add(item);
                }
            }
            return Result.ok(todos);
        } catch (Exception e) {
            return Result.fail("获取待办任务失败: " + e.getMessage());
        }
    }

    /**
     * 获取当前学生已选课程的全部作业及本人提交/批改状态
     */
    @GetMapping("/homework")
    @Transactional(readOnly = true)
    public Result<List<Map<String, Object>>> getHomework() {
        try {
            Student student = resolveOrCreateCurrentStudent();
            List<Course> enrolledCourses = getEnrolledCourses(student.getStudentId());
            List<Map<String, Object>> result = new ArrayList<>();

            for (Course course : enrolledCourses) {
                List<Homework> homeworks = homeworkRepository.findByCourseIdOrderByCreateTimeDesc(course.getId());
                for (Homework hw : homeworks) {
                    if ("DRAFT".equalsIgnoreCase(hw.getStatus())) {
                        continue;
                    }
                    Optional<HomeworkSubmission> subOpt = submissionRepository
                            .findByHomeworkIdAndStudentId(hw.getId(), student.getId());

                    String derivedStatus = "pending";
                    if (subOpt.isPresent()) {
                        String rawStatus = subOpt.get().getStatus();
                        derivedStatus = "GRADED".equalsIgnoreCase(rawStatus) ? "graded" : "submitted";
                    }

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", hw.getId());
                    item.put("courseId", course.getId());
                    item.put("course", course.getName());
                    item.put("title", hw.getTitle());
                    item.put("description", hw.getDescription());
                    item.put("deadline", hw.getDeadline() != null ? hw.getDeadline().format(DATE_TIME_FMT) : "无固定截止时间");
                    item.put("totalScore", hw.getTotalScore() != null ? hw.getTotalScore() : 100);
                    item.put("status", derivedStatus);

                    if (subOpt.isPresent()) {
                        HomeworkSubmission sub = subOpt.get();
                        item.put("score", sub.getScore());
                        item.put("feedback", sub.getFeedback());
                        item.put("submittedContent", sub.getContent());
                        item.put("submitTime", sub.getSubmitTime() != null ? sub.getSubmitTime().format(DATE_TIME_FMT) : null);
                        item.put("gradeTime", sub.getGradeTime() != null ? sub.getGradeTime().format(DATE_TIME_FMT) : null);
                    }
                    result.add(item);
                }
            }
            return Result.ok(result);
        } catch (Exception e) {
            return Result.fail("获取作业列表失败: " + e.getMessage());
        }
    }

    /**
     * 学生在线提交或更新作业作答内容，校验必须已选修所属课程
     */
    @PostMapping("/homework/{homeworkId}/submit")
    @Transactional
    public Result<HomeworkSubmissionDTO> submitHomework(
            @PathVariable Long homeworkId,
            @RequestBody Map<String, String> payload) {
        try {
            Student student = resolveOrCreateCurrentStudent();
            Homework homework = homeworkRepository.findById(homeworkId)
                    .orElseThrow(() -> new IllegalArgumentException("作业不存在: " + homeworkId));
            Course course = courseRepository.findById(homework.getCourseId())
                    .orElseThrow(() -> new IllegalArgumentException("所属课程不存在"));

            if (!isStudentEnrolled(course, student.getStudentId())) {
                return Result.fail("请先选修《" + course.getName() + "》课程后再提交作业");
            }

            HomeworkSubmissionDTO dto = new HomeworkSubmissionDTO();
            dto.setHomeworkId(homeworkId);
            dto.setStudentId(student.getId());
            dto.setContent(payload.get("content"));
            dto.setFileUrl(payload.get("fileUrl"));

            HomeworkSubmissionDTO saved = homeworkService.submitHomework(dto);
            return Result.ok(saved);
        } catch (Exception e) {
            return Result.fail("提交作业失败: " + e.getMessage());
        }
    }

    /**
     * 获取学生个人资料及基于真实选课、作业提交、批改成绩汇总的学习指标
     */
    @GetMapping("/profile")
    @Transactional
    public Result<Map<String, Object>> getProfile() {
        try {
            User user = getCurrentUserEntity();
            Student student = resolveOrCreateCurrentStudent();
            List<Course> enrolledCourses = getEnrolledCourses(student.getStudentId());
            List<HomeworkSubmission> submissions = submissionRepository.findByStudentIdOrderBySubmitTimeDesc(student.getId());

            double averageScore = submissions.stream()
                    .filter(s -> s.getScore() != null)
                    .mapToInt(HomeworkSubmission::getScore)
                    .average()
                    .orElse(0.0);

            Map<String, Object> stats = new LinkedHashMap<>();
            stats.put("enrolledCourses", enrolledCourses.size());
            stats.put("submittedHomework", submissions.size());
            stats.put("averageScore", Math.round(averageScore * 10.0) / 10.0);

            Map<String, Object> profile = new LinkedHashMap<>();
            profile.put("id", student.getId());
            profile.put("userId", user.getId());
            profile.put("name", student.getName());
            profile.put("username", user.getUsername());
            profile.put("studentId", student.getStudentId());
            profile.put("className", student.getClassName() != null ? student.getClassName() : "创新实验班");
            profile.put("major", student.getMajor() != null ? student.getMajor() : "计算机科学与技术");
            profile.put("year", student.getGrade() != null ? student.getGrade() + "级" : "2023级");
            profile.put("stats", stats);

            return Result.ok(profile);
        } catch (Exception e) {
            return Result.fail("获取个人资料失败: " + e.getMessage());
        }
    }

    /**
     * 基于 homework_submission 真实提交时间汇总周一至周日作业提交频次
     */
    @GetMapping("/weekly-stats")
    @Transactional(readOnly = true)
    public Result<List<Map<String, Object>>> getWeeklyStats() {
        try {
            Student student = resolveOrCreateCurrentStudent();
            List<HomeworkSubmission> submissions = submissionRepository.findByStudentIdOrderBySubmitTimeDesc(student.getId());
            int[] dayCounts = new int[7];
            for (HomeworkSubmission sub : submissions) {
                if (sub.getSubmitTime() != null) {
                    int idx = sub.getSubmitTime().getDayOfWeek().getValue() - 1;
                    dayCounts[idx]++;
                }
            }

            String[] days = {"周一", "周二", "周三", "周四", "周五", "周六", "周日"};
            List<Map<String, Object>> data = new ArrayList<>();
            for (int i = 0; i < days.length; i++) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("name", days[i]);
                item.put("count", dayCounts[i]);
                data.add(item);
            }
            return Result.ok(data);
        } catch (Exception e) {
            return Result.fail("获取学习趋势失败: " + e.getMessage());
        }
    }

    private User getCurrentUserEntity() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthUser authUser)) {
            throw new AccessDeniedException("未登录或登录已过期");
        }
        return userRepository.findById(authUser.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("用户账号不存在"));
    }

    private Student resolveOrCreateCurrentStudent() {
        User user = getCurrentUserEntity();
        Optional<Student> byUserId = studentRepository.findByUserId(user.getId());
        if (byUserId.isPresent()) {
            return byUserId.get();
        }
        Optional<Student> byStudentNo = studentRepository.findByStudentId(user.getUsername());
        if (byStudentNo.isPresent()) {
            Student existing = byStudentNo.get();
            existing.setUserId(user.getId());
            return studentRepository.save(existing);
        }

        Student created = new Student();
        created.setUserId(user.getId());
        created.setStudentId(user.getUsername());
        created.setName(user.getRealName() != null && !user.getRealName().isBlank() ? user.getRealName() : user.getUsername());
        created.setClassName("创新实验1班");
        created.setMajor("计算机科学与技术");
        created.setGrade("2023");
        return studentRepository.save(created);
    }

    private List<Course> getEnrolledCourses(String studentNo) {
        List<Course> result = new ArrayList<>();
        for (Course course : courseRepository.findAll()) {
            if (!"ARCHIVED".equalsIgnoreCase(course.getStatus())
                    && !"DRAFT".equalsIgnoreCase(course.getStatus())
                    && isStudentEnrolled(course, studentNo)) {
                result.add(course);
            }
        }
        return result;
    }

    private boolean isStudentEnrolled(Course course, String studentNo) {
        return course.getStudents().stream()
                .anyMatch(cs -> cs.getStudentId().equals(studentNo));
    }

    private Map<String, Object> buildCourseItem(Course course, Student student, boolean enrolled) {
        String teacherName = userRepository.findById(course.getTeacherId())
                .map(u -> u.getRealName() != null && !u.getRealName().isBlank() ? u.getRealName() : u.getUsername())
                .orElse("授课教师");

        String scheduleTime = formatScheduleTime(course);
        List<Homework> homeworks = homeworkRepository.findByCourseIdOrderByCreateTimeDesc(course.getId());
        long publishedCount = homeworks.stream().filter(h -> !"DRAFT".equalsIgnoreCase(h.getStatus())).count();
        long submittedCount = 0;
        if (enrolled && publishedCount > 0) {
            for (Homework hw : homeworks) {
                if (!"DRAFT".equalsIgnoreCase(hw.getStatus())
                        && submissionRepository.findByHomeworkIdAndStudentId(hw.getId(), student.getId()).isPresent()) {
                    submittedCount++;
                }
            }
        }
        int progress = (enrolled && publishedCount > 0)
                ? (int) Math.min(100L, Math.round(submittedCount * 100.0 / publishedCount))
                : 0;

        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", course.getId());
        item.put("code", course.getCourseCode() != null ? course.getCourseCode() : ("COURSE-" + course.getId()));
        item.put("name", course.getName());
        item.put("professor", teacherName);
        item.put("room", course.getClassroom() != null ? course.getClassroom() : "教学楼待定");
        item.put("time", scheduleTime);
        item.put("semester", course.getSemester());
        item.put("courseType", course.getCourseType());
        item.put("totalHours", course.getTotalHours());
        item.put("enrolled", enrolled);
        item.put("progress", progress);
        item.put("status", course.getStatus());
        return item;
    }

    private static String formatScheduleTime(Course course) {
        String[] weeks = {"", "周一", "周二", "周三", "周四", "周五", "周六", "周日"};
        if (course.getWeekDay() != null && course.getWeekDay() >= 1 && course.getWeekDay() <= 7) {
            String day = weeks[course.getWeekDay()];
            if (course.getStartTime() != null && course.getEndTime() != null) {
                return day + " " + course.getStartTime().toString().substring(0, 5) + "-" + course.getEndTime().toString().substring(0, 5);
            }
            return day;
        }
        return course.getSemester() != null ? course.getSemester() : "待排课";
    }
}
