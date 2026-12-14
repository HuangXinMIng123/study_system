package com.study_system.teaching.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 课程传输对象
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseDTO {
    private Long id;
    private String name;
    private String courseCode;
    private Long teacherId;
    private String semester;
    private String courseType;
    private BigDecimal credit;
    private Integer totalHours;
    private Long templateId;
    private String status;
    private Integer weekDay;
    private String startTime;
    private String endTime;
    private String classroom;
    private Integer studentCount;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
