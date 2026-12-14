package com.study_system.teaching.service;

import com.study_system.teaching.dto.HomeworkDTO;
import com.study_system.teaching.dto.HomeworkSubmissionDTO;

import java.util.List;

/**
 * 作业服务接口
 */
public interface HomeworkService {
    
    /**
     * 创建作业
     */
    HomeworkDTO createHomework(HomeworkDTO homeworkDTO);
    
    /**
     * 获取作业详情
     */
    HomeworkDTO getHomeworkById(Long id);
    
    /**
     * 获取课程的所有作业
     */
    List<HomeworkDTO> getHomeworksByCourseId(Long courseId);
    
    /**
     * 更新作业
     */
    HomeworkDTO updateHomework(Long id, HomeworkDTO homeworkDTO);
    
    /**
     * 删除作业
     */
    void deleteHomework(Long id);
    
    /**
     * 提交作业
     */
    HomeworkSubmissionDTO submitHomework(HomeworkSubmissionDTO submissionDTO);
    
    /**
     * 批改作业
     */
    HomeworkSubmissionDTO gradeHomework(Long submissionId, Integer score, String feedback);
    
    /**
     * 获取作业的所有提交
     */
    List<HomeworkSubmissionDTO> getSubmissionsByHomeworkId(Long homeworkId);
    
    /**
     * 获取学生的作业提交
     */
    HomeworkSubmissionDTO getSubmissionByHomeworkAndStudent(Long homeworkId, Long studentId);

    /**
     * 根据提交记录解析所属课程ID，用于跨教师权限归属核验
     */
    Long getCourseIdBySubmissionId(Long submissionId);
}
