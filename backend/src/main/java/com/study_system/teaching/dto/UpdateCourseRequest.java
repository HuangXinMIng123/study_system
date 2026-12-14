package com.study_system.teaching.dto;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * 更新课程请求DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateCourseRequest {
    
    @Size(max = 255, message = "课程名称长度不能超过255个字符")
    private String name;
    
    @Size(max = 255, message = "课程代码长度不能超过255个字符")
    private String courseCode;
    
    @Size(max = 255, message = "学期长度不能超过255个字符")
    private String semester;
    
    @Size(max = 255, message = "课程类型长度不能超过255个字符")
    private String courseType;
    
    private BigDecimal credit;
    
    @Positive(message = "总学时必须大于0")
    private Integer totalHours;
    
    @Size(max = 20, message = "状态长度不能超过20个字符")
    private String status;
}
