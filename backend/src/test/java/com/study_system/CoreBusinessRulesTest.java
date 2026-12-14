package com.study_system;

import com.study_system.dto.UserDTO;
import com.study_system.entity.Message;
import com.study_system.entity.User;
import com.study_system.teaching.controller.HomeworkController;
import com.study_system.teaching.controller.MessageController;
import com.study_system.teaching.dto.HomeworkSubmissionDTO;
import com.study_system.teaching.entity.Course;
import com.study_system.teaching.entity.CourseStudent;
import com.study_system.teaching.entity.Homework;
import com.study_system.teaching.entity.HomeworkSubmission;
import com.study_system.teaching.entity.Student;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.teaching.repository.HomeworkRepository;
import com.study_system.teaching.repository.HomeworkSubmissionRepository;
import com.study_system.teaching.repository.StudentRepository;
import com.study_system.teaching.service.impl.HomeworkServiceImpl;
import com.study_system.teaching.service.impl.StudentServiceImpl;
import com.study_system.repository.MessageRepository;
import com.study_system.repository.UserRepository;
import com.study_system.security.AuthUser;
import com.study_system.security.JwtClaims;
import com.study_system.security.JwtService;
import com.study_system.security.ResourceAuthorizationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CoreBusinessRulesTest {

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private HomeworkRepository homeworkRepository;

    @Mock
    private HomeworkSubmissionRepository submissionRepository;

    @InjectMocks
    private StudentServiceImpl studentService;

    @InjectMocks
    private HomeworkServiceImpl homeworkService;

    @Test
    void removeStudentFromCourseShouldMatchByBusinessStudentId() {
        Course course = new Course();
        course.setId(10L);
        CourseStudent cs = new CourseStudent();
        cs.setCourse(course);
        cs.setStudentId("2023006");
        cs.setStudentName("李明");
        course.setStudents(new ArrayList<>());
        course.getStudents().add(cs);

        Student student = new Student();
        student.setId(6L);
        student.setStudentId("2023006");
        student.setName("李明");

        when(courseRepository.findById(10L)).thenReturn(Optional.of(course));
        when(studentRepository.findById(6L)).thenReturn(Optional.of(student));

        studentService.removeStudentFromCourse(10L, 6L);

        assertTrue(course.getStudents().isEmpty());
        verify(courseRepository).save(course);
    }

    @Test
    void gradeHomeworkShouldRejectOutOfRangeScores() {
        Homework hw = new Homework();
        hw.setId(5L);
        hw.setTotalScore(100);

        HomeworkSubmission sub = new HomeworkSubmission();
        sub.setId(9L);
        sub.setHomeworkId(5L);
        sub.setStudentId(6L);

        when(submissionRepository.findById(9L)).thenReturn(Optional.of(sub));
        when(homeworkRepository.findById(5L)).thenReturn(Optional.of(hw));

        assertThrows(IllegalArgumentException.class, () -> homeworkService.gradeHomework(9L, 105, "超满分"));
        assertThrows(IllegalArgumentException.class, () -> homeworkService.gradeHomework(9L, -1, "负分"));

        when(submissionRepository.save(any(HomeworkSubmission.class))).thenAnswer(inv -> inv.getArgument(0));
        var graded = homeworkService.gradeHomework(9L, 95, "逻辑清晰");
        assertEquals(95, graded.getScore());
        assertEquals("GRADED", graded.getStatus());
    }

    @Test
    void jwtServiceShouldRejectWeakSecretAndVerifyValidToken() {
        JwtService jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "secret", "change-me-in-production");
        assertThrows(IllegalStateException.class, () -> ReflectionTestUtils.invokeMethod(jwtService, "validateSigningSecret"));

        ReflectionTestUtils.setField(jwtService, "secret", "Unit-Test-Strong-Secret-2026");
        ReflectionTestUtils.setField(jwtService, "expirationSeconds", 3600L);
        ReflectionTestUtils.invokeMethod(jwtService, "validateSigningSecret");

        UserDTO user = new UserDTO();
        user.setId(3L);
        user.setUsername("student1");
        user.setRole("STUDENT");

        String token = jwtService.generateToken(user);
        JwtClaims claims = jwtService.verify(token);
        assertNotNull(claims);
        assertEquals(3L, claims.getUserId());
        assertEquals("student1", claims.getUsername());
        assertEquals("STUDENT", claims.getRole());
        assertNull(jwtService.verify(token + "tamper"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void messageControllerShouldEnforceTeacherPublishAndRecipientIsolation() {
        MessageRepository messageRepo = mock(MessageRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        ResourceAuthorizationService authzService = mock(ResourceAuthorizationService.class);
        MessageController controller = new MessageController(
                messageRepo, userRepo, courseRepository, studentRepository, authzService);

        try {
            // 1. 学生角色尝试调用发布接口应被拒绝
            AuthUser studentAuth = new AuthUser(3L, "student1", "STUDENT");
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(studentAuth, null, List.of()));
            assertThrows(AccessDeniedException.class, () ->
                    controller.publishAnnouncement(Map.of("title", "违规通知", "content", "测试")));

            // 2. 教师按课程发布公告应投递至课程学生并写入教师已读留存
            AuthUser teacherAuth = new AuthUser(2L, "teacher1", "TEACHER");
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(teacherAuth, null, List.of()));

            Course course = new Course();
            course.setId(1L);
            CourseStudent cs = new CourseStudent();
            cs.setCourse(course);
            cs.setStudentId("2023006");
            course.setStudents(List.of(cs));

            Student stu = new Student();
            stu.setId(6L);
            stu.setStudentId("2023006");
            stu.setUserId(3L);

            when(courseRepository.findById(1L)).thenReturn(Optional.of(course));
            when(studentRepository.findByStudentId("2023006")).thenReturn(Optional.of(stu));
            when(messageRepo.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));

            var resp = controller.publishAnnouncement(Map.of(
                    "title", "创新课程实验安排",
                    "content", "请本周五前提交开题报告。",
                    "courseId", 1,
                    "type", "system"
            ));
            assertEquals(1, resp.getBody().get("recipientCount"));

            ArgumentCaptor<List<Message>> captor = ArgumentCaptor.forClass(List.class);
            verify(messageRepo).saveAll(captor.capture());
            assertEquals(2, captor.getValue().size());
            assertTrue(captor.getValue().stream().anyMatch(m -> m.getReceiverId() == 3L && "unread".equals(m.getStatus())));
            assertTrue(captor.getValue().stream().anyMatch(m -> m.getReceiverId() == 2L && "read".equals(m.getStatus())));

            // 3. 学生试图标记他人消息为已读应被拒绝
            Message otherMsg = new Message();
            otherMsg.setId(99L);
            otherMsg.setReceiverId(3L);
            when(messageRepo.findById(99L)).thenReturn(Optional.of(otherMsg));
            assertThrows(AccessDeniedException.class, () -> controller.markAsRead(99L));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void submitHomeworkShouldRejectDraftAndGradedSubmissions() {
        Homework draftHw = new Homework();
        draftHw.setId(21L);
        draftHw.setStatus("DRAFT");
        when(homeworkRepository.findById(21L)).thenReturn(Optional.of(draftHw));

        HomeworkSubmissionDTO draftSubmit = new HomeworkSubmissionDTO();
        draftSubmit.setHomeworkId(21L);
        draftSubmit.setStudentId(6L);
        draftSubmit.setContent("测试草稿提交");
        assertThrows(IllegalArgumentException.class, () -> homeworkService.submitHomework(draftSubmit));

        Homework publishedHw = new Homework();
        publishedHw.setId(22L);
        publishedHw.setStatus("PUBLISHED");
        HomeworkSubmission gradedExisting = new HomeworkSubmission();
        gradedExisting.setId(30L);
        gradedExisting.setHomeworkId(22L);
        gradedExisting.setStudentId(6L);
        gradedExisting.setStatus("GRADED");

        when(homeworkRepository.findById(22L)).thenReturn(Optional.of(publishedHw));
        when(studentRepository.existsById(6L)).thenReturn(true);
        when(submissionRepository.findByHomeworkIdAndStudentId(22L, 6L)).thenReturn(Optional.of(gradedExisting));

        HomeworkSubmissionDTO gradedSubmit = new HomeworkSubmissionDTO();
        gradedSubmit.setHomeworkId(22L);
        gradedSubmit.setStudentId(6L);
        gradedSubmit.setContent("尝试覆盖已批改成绩");
        assertThrows(IllegalArgumentException.class, () -> homeworkService.submitHomework(gradedSubmit));
        verify(submissionRepository, never()).save(any());
    }

    @Test
    void homeworkControllerShouldEnforceCourseOwnerAuthorizationOnGrading() {
        HomeworkSubmission sub = new HomeworkSubmission();
        sub.setId(88L);
        sub.setHomeworkId(12L);
        Homework hw = new Homework();
        hw.setId(12L);
        hw.setCourseId(5L);
        Course course = new Course();
        course.setId(5L);
        course.setTeacherId(2L);

        when(submissionRepository.findById(88L)).thenReturn(Optional.of(sub));
        when(homeworkRepository.findById(12L)).thenReturn(Optional.of(hw));
        when(courseRepository.findById(5L)).thenReturn(Optional.of(course));

        ResourceAuthorizationService realAuthz = new ResourceAuthorizationService(courseRepository);
        HomeworkController controller = new HomeworkController(homeworkService, realAuthz);

        try {
            AuthUser otherTeacher = new AuthUser(99L, "teacher2", "TEACHER");
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(otherTeacher, null, List.of()));
            assertThrows(AccessDeniedException.class,
                    () -> controller.gradeHomework(88L, Map.of("score", 90, "feedback", "越权批改")));
            verify(submissionRepository, never()).save(any());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
