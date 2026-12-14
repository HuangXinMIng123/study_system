package com.study_system.teaching.controller;

import com.study_system.security.ResourceAuthorizationService;
import com.study_system.teaching.dto.HomeworkDTO;
import com.study_system.teaching.dto.HomeworkSubmissionDTO;
import com.study_system.teaching.service.HomeworkService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 作业控制器
 */
@RestController
@RequestMapping("/api/homework")
@RequiredArgsConstructor
@Slf4j
public class HomeworkController {

    private final HomeworkService homeworkService;
    private final ResourceAuthorizationService resourceAuthorizationService;

    /**
     * 创建作业
     */
    @PostMapping
    public ResponseEntity<HomeworkDTO> createHomework(@Valid @RequestBody HomeworkDTO homeworkDTO) {
        resourceAuthorizationService.assertCourseOwnerOrAdmin(homeworkDTO.getCourseId());
        log.info("创建作业: courseId={}, title={}", homeworkDTO.getCourseId(), homeworkDTO.getTitle());
        HomeworkDTO created = homeworkService.createHomework(homeworkDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * 获取作业详情
     */
    @GetMapping("/{id}")
    public ResponseEntity<HomeworkDTO> getHomeworkById(@PathVariable Long id) {
        HomeworkDTO homework = homeworkService.getHomeworkById(id);
        resourceAuthorizationService.assertCourseOwnerOrAdmin(homework.getCourseId());
        return ResponseEntity.ok(homework);
    }

    /**
     * 获取课程的所有作业
     */
    @GetMapping("/course/{courseId}")
    public ResponseEntity<List<HomeworkDTO>> getHomeworksByCourseId(@PathVariable Long courseId) {
        resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
        List<HomeworkDTO> homeworks = homeworkService.getHomeworksByCourseId(courseId);
        return ResponseEntity.ok(homeworks);
    }

    /**
     * 更新作业
     */
    @PutMapping("/{id}")
    public ResponseEntity<HomeworkDTO> updateHomework(
            @PathVariable Long id,
            @Valid @RequestBody HomeworkDTO homeworkDTO) {
        HomeworkDTO existing = homeworkService.getHomeworkById(id);
        resourceAuthorizationService.assertCourseOwnerOrAdmin(existing.getCourseId());
        HomeworkDTO updated = homeworkService.updateHomework(id, homeworkDTO);
        return ResponseEntity.ok(updated);
    }

    /**
     * 删除作业
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteHomework(@PathVariable Long id) {
        HomeworkDTO existing = homeworkService.getHomeworkById(id);
        resourceAuthorizationService.assertCourseOwnerOrAdmin(existing.getCourseId());
        homeworkService.deleteHomework(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * 提交作业
     */
    @PostMapping("/submit")
    public ResponseEntity<HomeworkSubmissionDTO> submitHomework(
            @Valid @RequestBody HomeworkSubmissionDTO submissionDTO) {
        HomeworkDTO existing = homeworkService.getHomeworkById(submissionDTO.getHomeworkId());
        resourceAuthorizationService.assertCourseOwnerOrAdmin(existing.getCourseId());
        log.info("提交作业: homeworkId={}, studentId={}",
            submissionDTO.getHomeworkId(), submissionDTO.getStudentId());
        HomeworkSubmissionDTO submitted = homeworkService.submitHomework(submissionDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(submitted);
    }

    /**
     * 批改作业
     */
    @PutMapping("/submissions/{submissionId}/grade")
    public ResponseEntity<HomeworkSubmissionDTO> gradeHomework(
            @PathVariable Long submissionId,
            @RequestBody Map<String, Object> gradeData) {
        Long courseId = homeworkService.getCourseIdBySubmissionId(submissionId);
        resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
        Object rawScore = gradeData.get("score");
        Integer score = rawScore instanceof Number number ? number.intValue() : null;
        String feedback = gradeData.get("feedback") != null ? String.valueOf(gradeData.get("feedback")) : null;

        log.info("批改作业: submissionId={}, score={}", submissionId, score);
        HomeworkSubmissionDTO graded = homeworkService.gradeHomework(submissionId, score, feedback);
        return ResponseEntity.ok(graded);
    }

    /**
     * 获取作业的所有提交
     */
    @GetMapping("/{homeworkId}/submissions")
    public ResponseEntity<List<HomeworkSubmissionDTO>> getSubmissionsByHomeworkId(
            @PathVariable Long homeworkId) {
        HomeworkDTO existing = homeworkService.getHomeworkById(homeworkId);
        resourceAuthorizationService.assertCourseOwnerOrAdmin(existing.getCourseId());
        List<HomeworkSubmissionDTO> submissions = homeworkService.getSubmissionsByHomeworkId(homeworkId);
        return ResponseEntity.ok(submissions);
    }

    /**
     * 获取学生的作业提交
     */
    @GetMapping("/{homeworkId}/submissions/student/{studentId}")
    public ResponseEntity<HomeworkSubmissionDTO> getSubmissionByHomeworkAndStudent(
            @PathVariable Long homeworkId,
            @PathVariable Long studentId) {
        HomeworkDTO existing = homeworkService.getHomeworkById(homeworkId);
        resourceAuthorizationService.assertCourseOwnerOrAdmin(existing.getCourseId());
        HomeworkSubmissionDTO submission = homeworkService.getSubmissionByHomeworkAndStudent(homeworkId, studentId);
        return ResponseEntity.ok(submission);
    }
}
