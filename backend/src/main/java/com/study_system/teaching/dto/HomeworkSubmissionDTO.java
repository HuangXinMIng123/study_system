package com.study_system.teaching.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 作业提交DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HomeworkSubmissionDTO {
    private Long id;
    private Long homeworkId;
    private Long studentId;
    private String content;
    private String fileUrl;
    private Integer score;
    private String feedback;
    private String status;
    private LocalDateTime submitTime;
    private LocalDateTime gradeTime;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
    
    // 关联信息
    private String studentName;
    private String studentNumber;
    private String homeworkTitle;
}
