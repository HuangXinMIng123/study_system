package com.study_system.teaching.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * 创建课程请求DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateCourseRequest {
    
    @NotBlank(message = "课程名称不能为空")
    @Size(max = 255, message = "课程名称长度不能超过255个字符")
    private String name;
    
    @Size(max = 255, message = "课程代码长度不能超过255个字符")
    private String courseCode;
    
    @NotNull(message = "教师ID不能为空")
    private Long teacherId;
    
    @NotBlank(message = "学期不能为空")
    @Size(max = 255, message = "学期长度不能超过255个字符")
    private String semester;
    
    @NotBlank(message = "课程类型不能为空")
    @Size(max = 255, message = "课程类型长度不能超过255个字符")
    private String courseType;
    
    private BigDecimal credit;
    
    @NotNull(message = "总学时不能为空")
    @Positive(message = "总学时必须大于0")
    private Integer totalHours;
    
    private Long templateId;
    
    // 排课相关字段
    private Integer weekDay;
    
    private String startTime;
    
    private String endTime;
    
    @Size(max = 255, message = "教室名称长度不能超过255个字符")
    private String classroom;
}
