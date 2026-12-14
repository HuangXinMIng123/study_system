package com.study_system.teaching.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 学生DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentDTO {
    private Long id;
    private String studentId;
    private String name;
    private String className;
    private String major;
    private String grade;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
