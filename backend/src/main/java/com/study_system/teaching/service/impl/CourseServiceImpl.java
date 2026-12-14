package com.study_system.teaching.service.impl;

import com.study_system.teaching.dto.CourseDashboardDTO;
import com.study_system.teaching.dto.CourseDTO;
import com.study_system.teaching.dto.CreateCourseRequest;
import com.study_system.teaching.dto.UpdateCourseRequest;
import com.study_system.teaching.entity.Course;
import com.study_system.teaching.entity.Student;
import com.study_system.teaching.exception.ResourceNotFoundException;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.teaching.repository.HomeworkSubmissionRepository;
import com.study_system.teaching.repository.StudentRepository;
import com.study_system.teaching.service.CourseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 课程管理服务实现：处理教师开课、课程表排期校核、课程状态维护与选课名册读取
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final HomeworkSubmissionRepository homeworkSubmissionRepository;
    private final StudentRepository studentRepository;

    @Override
    @Transactional(readOnly = true)
    public List<CourseDTO> getAllCourses() {
        return courseRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseDTO> getTeacherCourses(Long teacherId, String term) {
        if (teacherId == null) {
            throw new IllegalArgumentException("教师ID不能为空");
        }
        List<Course> courses = (term != null && !term.trim().isEmpty())
                ? courseRepository.findByTeacherIdAndSemester(teacherId, term.trim())
                : courseRepository.findByTeacherId(teacherId);
        return courses.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public CourseDashboardDTO getCourseDashboard(Long courseId) {
        if (courseId == null) {
            throw new IllegalArgumentException("课程ID不能为空");
        }
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("课程不存在: id=" + courseId));

        Long studentCount = courseRepository.countStudentsByCourseId(courseId);
        long safeStudents = studentCount != null ? studentCount : 0L;
        Double submissionRate = calculateHomeworkSubmissionRate(courseId, safeStudents);

        CourseDashboardDTO dashboard = new CourseDashboardDTO();
        dashboard.setCourseId(courseId);
        dashboard.setCourseName(course.getName());
        dashboard.setStudentCount((int) safeStudents);
        dashboard.setAttendanceRate(0.0);
        dashboard.setHomeworkSubmissionRate(submissionRate);
        return dashboard;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Student> getCourseStudents(Long courseId) {
        if (courseId == null) {
            throw new IllegalArgumentException("课程ID不能为空");
        }
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("课程不存在: id=" + courseId));

        return course.getStudents().stream()
                .map(cs -> studentRepository.findByStudentId(cs.getStudentId()))
                .filter(java.util.Optional::isPresent)
                .map(java.util.Optional::get)
                .collect(Collectors.toList());
    }

    /**
     * 按选课人数与已发布作业数统计课程平均提交率，避免分母为 0 产生异常
     */
    private Double calculateHomeworkSubmissionRate(Long courseId, Long studentCount) {
        if (studentCount == null || studentCount <= 0) {
            return 0.0;
        }
        Long totalSubmissions = homeworkSubmissionRepository.countSubmissionsByCourseId(courseId);
        Long totalHomework = courseRepository.countHomeworkByCourseId(courseId);
        if (totalHomework == null || totalHomework <= 0) {
            return 0.0;
        }
        double expected = studentCount * totalHomework;
        double rate = ((totalSubmissions != null ? totalSubmissions : 0L) / expected) * 100.0;
        return Math.min(100.0, Math.round(rate * 10.0) / 10.0);
    }

    @Override
    @Transactional
    public CourseDTO createCourse(CreateCourseRequest request) {
        validateRequiredFields(request);

        Course course = new Course();
        course.setName(request.getName().trim());
        course.setCourseCode(request.getCourseCode() != null ? request.getCourseCode().trim() : null);
        course.setTeacherId(request.getTeacherId());
        course.setSemester(request.getSemester().trim());
        course.setCourseType(request.getCourseType().trim());
        course.setCredit(request.getCredit());
        course.setTotalHours(request.getTotalHours());
        course.setStatus("PUBLISHED");

        // 校核排课起止时间，防止下课时间早于上课时间
        LocalTime start = parseOptionalTime(request.getStartTime());
        LocalTime end = parseOptionalTime(request.getEndTime());
        if (start != null && end != null && !end.isAfter(start)) {
            throw new IllegalArgumentException("排课结束时间必须晚于开始时间");
        }
        if (request.getWeekDay() != null) {
            if (request.getWeekDay() < 1 || request.getWeekDay() > 7) {
                throw new IllegalArgumentException("上课星期须在 1 到 7 之间");
            }
            course.setWeekDay(request.getWeekDay());
        }
        course.setStartTime(start);
        course.setEndTime(end);
        if (request.getClassroom() != null && !request.getClassroom().trim().isEmpty()) {
            course.setClassroom(request.getClassroom().trim());
        }

        Course saved = courseRepository.save(course);
        log.info("课程创建成功: courseId={}, code={}", saved.getId(), saved.getCourseCode());
        return convertToDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public CourseDTO getCourseById(Long courseId) {
        if (courseId == null) {
            throw new IllegalArgumentException("课程ID不能为空");
        }
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("课程不存在: id=" + courseId));
        return convertToDTO(course);
    }

    @Override
    @Transactional
    public CourseDTO updateCourse(Long courseId, UpdateCourseRequest request) {
        if (courseId == null) {
            throw new IllegalArgumentException("课程ID不能为空");
        }
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("课程不存在: id=" + courseId));

        if (request.getName() != null) course.setName(request.getName().trim());
        if (request.getCourseCode() != null) course.setCourseCode(request.getCourseCode().trim());
        if (request.getSemester() != null) course.setSemester(request.getSemester().trim());
        if (request.getCourseType() != null) course.setCourseType(request.getCourseType().trim());
        if (request.getCredit() != null) course.setCredit(request.getCredit());
        if (request.getTotalHours() != null) course.setTotalHours(request.getTotalHours());
        if (request.getStatus() != null) course.setStatus(request.getStatus().trim());

        Course updated = courseRepository.save(course);
        log.info("更新课程信息成功: courseId={}", updated.getId());
        return convertToDTO(updated);
    }

    @Override
    @Transactional
    public void deleteCourse(Long courseId) {
        if (courseId == null) {
            throw new IllegalArgumentException("课程ID不能为空");
        }
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("课程不存在: id=" + courseId));
        courseRepository.delete(course);
        log.info("删除课程完成: courseId={}", courseId);
    }

    private LocalTime parseOptionalTime(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return LocalTime.parse(value.trim());
    }

    private void validateRequiredFields(CreateCourseRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("课程名称不能为空");
        }
        if (request.getTeacherId() == null) {
            throw new IllegalArgumentException("教师ID不能为空");
        }
        if (request.getSemester() == null || request.getSemester().trim().isEmpty()) {
            throw new IllegalArgumentException("学期不能为空");
        }
        if (request.getCourseType() == null || request.getCourseType().trim().isEmpty()) {
            throw new IllegalArgumentException("课程类型不能为空");
        }
        if (request.getTotalHours() == null || request.getTotalHours() <= 0) {
            throw new IllegalArgumentException("总学时必须大于0");
        }
    }

    private CourseDTO convertToDTO(Course course) {
        CourseDTO dto = new CourseDTO();
        dto.setId(course.getId());
        dto.setName(course.getName());
        dto.setCourseCode(course.getCourseCode());
        dto.setTeacherId(course.getTeacherId());
        dto.setSemester(course.getSemester());
        dto.setCourseType(course.getCourseType());
        dto.setCredit(course.getCredit());
        dto.setTotalHours(course.getTotalHours());
        dto.setTemplateId(course.getTemplateId());
        dto.setStatus(course.getStatus());
        dto.setWeekDay(course.getWeekDay());
        dto.setStartTime(course.getStartTime() != null ? course.getStartTime().toString().substring(0, 5) : null);
        dto.setEndTime(course.getEndTime() != null ? course.getEndTime().toString().substring(0, 5) : null);
        dto.setClassroom(course.getClassroom());
        Long enrolledCount = courseRepository.countStudentsByCourseId(course.getId());
        dto.setStudentCount(enrolledCount != null ? enrolledCount.intValue() : 0);
        dto.setCreateTime(course.getCreateTime());
        dto.setUpdateTime(course.getUpdateTime());
        return dto;
    }
}
