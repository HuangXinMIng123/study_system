package com.study_system.teaching.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 课程仪表板DTO
 * 包含课程统计信息：学生人数、出勤率、作业提交率
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseDashboardDTO {
    
    private Long courseId;
    private String courseName;
    private Integer studentCount;
    private Double attendanceRate;
    private Double homeworkSubmissionRate;
}
