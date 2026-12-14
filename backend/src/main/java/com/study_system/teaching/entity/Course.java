package com.study_system.teaching.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * 课程核心实体
 */
@Entity
@Table(name = "course", indexes = {
    @Index(name = "idx_teacher_id", columnList = "teacher_id"),
    @Index(name = "idx_semester", columnList = "semester")
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "course_code", length = 255)
    private String courseCode;

    @Column(name = "teacher_id", nullable = false)
    private Long teacherId;

    @Column(name = "semester", nullable = false, length = 255)
    private String semester;

    @Column(name = "course_type", nullable = false, length = 255)
    private String courseType;

    @Column(name = "credit", precision = 3, scale = 1)
    private BigDecimal credit;

    @Column(name = "total_hours")
    private Integer totalHours;

    @Column(name = "template_id")
    private Long templateId;

    @Column(name = "status", length = 20)
    private String status = "PUBLISHED";

    @Column(name = "week_day")
    private Integer weekDay;

    @Column(name = "start_time")
    private LocalTime startTime;

    @Column(name = "end_time")
    private LocalTime endTime;

    @Column(name = "classroom", length = 255)
    private String classroom;

    @CreatedDate
    @Column(name = "create_time", nullable = false, updatable = false)
    private LocalDateTime createTime;

    @LastModifiedDate
    @Column(name = "update_time", nullable = false)
    private LocalDateTime updateTime;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CourseStudent> students = new ArrayList<>();
}
