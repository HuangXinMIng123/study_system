package com.study_system.teaching.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 作业DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HomeworkDTO {
    private Long id;
    private Long courseId;
    private Long chapterId;
    private String title;
    private String description;
    private LocalDateTime deadline;
    private Integer totalScore;
    private String status;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
    
    // 统计信息
    private Integer totalSubmissions;
    private Integer gradedSubmissions;
    private Double averageScore;
}
