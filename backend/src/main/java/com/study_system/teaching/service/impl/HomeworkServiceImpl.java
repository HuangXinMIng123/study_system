package com.study_system.teaching.service.impl;

import com.study_system.teaching.dto.HomeworkDTO;
import com.study_system.teaching.dto.HomeworkSubmissionDTO;
import com.study_system.teaching.entity.Homework;
import com.study_system.teaching.entity.HomeworkSubmission;
import com.study_system.teaching.repository.HomeworkRepository;
import com.study_system.teaching.repository.HomeworkSubmissionRepository;
import com.study_system.teaching.repository.StudentRepository;
import com.study_system.teaching.service.HomeworkService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 作业发布、学生提交与教师评分业务逻辑实现
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class HomeworkServiceImpl implements HomeworkService {

    private final HomeworkRepository homeworkRepository;
    private final HomeworkSubmissionRepository submissionRepository;
    private final StudentRepository studentRepository;

    @Override
    @Transactional
    public HomeworkDTO createHomework(HomeworkDTO homeworkDTO) {
        if (homeworkDTO.getTotalScore() != null && homeworkDTO.getTotalScore() <= 0) {
            throw new IllegalArgumentException("作业满分分值必须大于 0");
        }
        Homework homework = convertToEntity(homeworkDTO);
        Homework saved = homeworkRepository.save(homework);
        log.info("发布作业成功: id={}, courseId={}, title={}", saved.getId(), saved.getCourseId(), saved.getTitle());
        return convertToDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public HomeworkDTO getHomeworkById(Long id) {
        Homework homework = homeworkRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("作业不存在: " + id));
        return convertToDTO(homework);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HomeworkDTO> getHomeworksByCourseId(Long courseId) {
        return homeworkRepository.findByCourseIdOrderByCreateTimeDesc(courseId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public HomeworkDTO updateHomework(Long id, HomeworkDTO homeworkDTO) {
        Homework homework = homeworkRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("作业不存在: " + id));

        if (homeworkDTO.getTitle() != null) {
            homework.setTitle(homeworkDTO.getTitle().trim());
        }
        if (homeworkDTO.getDescription() != null) {
            homework.setDescription(homeworkDTO.getDescription());
        }
        if (homeworkDTO.getDeadline() != null) {
            homework.setDeadline(homeworkDTO.getDeadline());
        }
        if (homeworkDTO.getTotalScore() != null) {
            if (homeworkDTO.getTotalScore() <= 0) {
                throw new IllegalArgumentException("作业满分分值必须大于 0");
            }
            homework.setTotalScore(homeworkDTO.getTotalScore());
        }
        if (homeworkDTO.getStatus() != null) {
            homework.setStatus(homeworkDTO.getStatus());
        }

        Homework updated = homeworkRepository.save(homework);
        log.info("更新作业成功: id={}", id);
        return convertToDTO(updated);
    }

    @Override
    @Transactional
    public void deleteHomework(Long id) {
        if (!homeworkRepository.existsById(id)) {
            throw new IllegalArgumentException("作业不存在: " + id);
        }
        homeworkRepository.deleteById(id);
        log.info("删除作业成功: id={}", id);
    }

    @Override
    @Transactional
    public HomeworkSubmissionDTO submitHomework(HomeworkSubmissionDTO submissionDTO) {
        Homework homework = homeworkRepository.findById(submissionDTO.getHomeworkId())
                .orElseThrow(() -> new IllegalArgumentException("作业不存在: " + submissionDTO.getHomeworkId()));

        if ("CLOSED".equalsIgnoreCase(homework.getStatus())) {
            throw new IllegalArgumentException("该作业已关闭提交");
        }
        if ("DRAFT".equalsIgnoreCase(homework.getStatus())) {
            throw new IllegalArgumentException("该作业尚未发布，暂不可提交");
        }
        if (!studentRepository.existsById(submissionDTO.getStudentId())) {
            throw new IllegalArgumentException("学生档案不存在: " + submissionDTO.getStudentId());
        }
        if ((submissionDTO.getContent() == null || submissionDTO.getContent().trim().isEmpty())
                && (submissionDTO.getFileUrl() == null || submissionDTO.getFileUrl().trim().isEmpty())) {
            throw new IllegalArgumentException("作业作答内容不能为空");
        }

        var existing = submissionRepository.findByHomeworkIdAndStudentId(
                submissionDTO.getHomeworkId(),
                submissionDTO.getStudentId()
        );

        HomeworkSubmission submission;
        if (existing.isPresent()) {
            submission = existing.get();
            if ("GRADED".equalsIgnoreCase(submission.getStatus())) {
                throw new IllegalArgumentException("该作业已批改评分，不可重复修改提交");
            }
            submission.setContent(submissionDTO.getContent());
            submission.setFileUrl(submissionDTO.getFileUrl());
            submission.setSubmitTime(LocalDateTime.now());
            submission.setStatus("SUBMITTED");
        } else {
            submission = new HomeworkSubmission();
            submission.setHomeworkId(submissionDTO.getHomeworkId());
            submission.setStudentId(submissionDTO.getStudentId());
            submission.setContent(submissionDTO.getContent());
            submission.setFileUrl(submissionDTO.getFileUrl());
            submission.setSubmitTime(LocalDateTime.now());
            submission.setStatus("SUBMITTED");
        }

        HomeworkSubmission saved = submissionRepository.save(submission);
        log.info("学生提交作业完成: homeworkId={}, studentId={}",
                submissionDTO.getHomeworkId(), submissionDTO.getStudentId());
        return convertSubmissionToDTO(saved);
    }

    @Override
    @Transactional
    public HomeworkSubmissionDTO gradeHomework(Long submissionId, Integer score, String feedback) {
        HomeworkSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new IllegalArgumentException("作业提交记录不存在: " + submissionId));

        if (score == null || score < 0) {
            throw new IllegalArgumentException("评分分值不能为空或小于 0");
        }

        // 校核评分不得突破所属作业设定的满分上限
        Homework homework = homeworkRepository.findById(submission.getHomeworkId())
                .orElseThrow(() -> new IllegalArgumentException("所属作业不存在: " + submission.getHomeworkId()));
        Integer maxScore = homework.getTotalScore() != null ? homework.getTotalScore() : 100;
        if (score > maxScore) {
            throw new IllegalArgumentException("作业评分不能超过满分上限(" + maxScore + "分)");
        }

        submission.setScore(score);
        submission.setFeedback(feedback);
        submission.setStatus("GRADED");
        submission.setGradeTime(LocalDateTime.now());

        HomeworkSubmission updated = submissionRepository.save(submission);
        log.info("作业批改完成: submissionId={}, score={}/{}", submissionId, score, maxScore);
        return convertSubmissionToDTO(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HomeworkSubmissionDTO> getSubmissionsByHomeworkId(Long homeworkId) {
        return submissionRepository.findByHomeworkIdOrderBySubmitTimeDesc(homeworkId).stream()
                .map(this::convertSubmissionToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public HomeworkSubmissionDTO getSubmissionByHomeworkAndStudent(Long homeworkId, Long studentId) {
        HomeworkSubmission submission = submissionRepository
                .findByHomeworkIdAndStudentId(homeworkId, studentId)
                .orElseThrow(() -> new IllegalArgumentException("作业提交记录不存在"));
        return convertSubmissionToDTO(submission);
    }

    @Override
    @Transactional(readOnly = true)
    public Long getCourseIdBySubmissionId(Long submissionId) {
        HomeworkSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new IllegalArgumentException("作业提交记录不存在: " + submissionId));
        Homework homework = homeworkRepository.findById(submission.getHomeworkId())
                .orElseThrow(() -> new IllegalArgumentException("所属作业不存在: " + submission.getHomeworkId()));
        return homework.getCourseId();
    }

    private HomeworkDTO convertToDTO(Homework homework) {
        HomeworkDTO dto = new HomeworkDTO();
        dto.setId(homework.getId());
        dto.setCourseId(homework.getCourseId());
        dto.setChapterId(homework.getChapterId());
        dto.setTitle(homework.getTitle());
        dto.setDescription(homework.getDescription());
        dto.setDeadline(homework.getDeadline());
        dto.setTotalScore(homework.getTotalScore());
        dto.setStatus(homework.getStatus());
        dto.setCreateTime(homework.getCreateTime());
        dto.setUpdateTime(homework.getUpdateTime());

        long totalSubmissions = submissionRepository.countByHomeworkId(homework.getId());
        long gradedSubmissions = submissionRepository.countByHomeworkIdAndStatus(homework.getId(), "GRADED");
        dto.setTotalSubmissions((int) totalSubmissions);
        dto.setGradedSubmissions((int) gradedSubmissions);

        return dto;
    }

    private Homework convertToEntity(HomeworkDTO dto) {
        Homework homework = new Homework();
        homework.setCourseId(dto.getCourseId());
        homework.setChapterId(dto.getChapterId());
        homework.setTitle(dto.getTitle());
        homework.setDescription(dto.getDescription());
        homework.setDeadline(dto.getDeadline());
        homework.setTotalScore(dto.getTotalScore() != null ? dto.getTotalScore() : 100);
        homework.setStatus(dto.getStatus() != null ? dto.getStatus() : "PUBLISHED");
        return homework;
    }

    private HomeworkSubmissionDTO convertSubmissionToDTO(HomeworkSubmission submission) {
        HomeworkSubmissionDTO dto = new HomeworkSubmissionDTO();
        dto.setId(submission.getId());
        dto.setHomeworkId(submission.getHomeworkId());
        dto.setStudentId(submission.getStudentId());
        dto.setContent(submission.getContent());
        dto.setFileUrl(submission.getFileUrl());
        dto.setScore(submission.getScore());
        dto.setFeedback(submission.getFeedback());
        dto.setStatus(submission.getStatus());
        dto.setSubmitTime(submission.getSubmitTime());
        dto.setGradeTime(submission.getGradeTime());
        dto.setCreateTime(submission.getCreateTime());
        dto.setUpdateTime(submission.getUpdateTime());

        if (submission.getStudent() != null) {
            dto.setStudentName(submission.getStudent().getName());
            dto.setStudentNumber(submission.getStudent().getStudentId());
        } else if (submission.getStudentId() != null) {
            studentRepository.findById(submission.getStudentId()).ifPresent(stu -> {
                dto.setStudentName(stu.getName());
                dto.setStudentNumber(stu.getStudentId());
            });
        }
        if (submission.getHomework() != null) {
            dto.setHomeworkTitle(submission.getHomework().getTitle());
        } else if (submission.getHomeworkId() != null) {
            homeworkRepository.findById(submission.getHomeworkId())
                    .ifPresent(hw -> dto.setHomeworkTitle(hw.getTitle()));
        }
        return dto;
    }
}
