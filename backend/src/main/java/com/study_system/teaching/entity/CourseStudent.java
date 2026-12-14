package com.study_system.teaching.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * 学生名单实体
 */
@Entity
@Table(name = "course_student", indexes = {
    @Index(name = "idx_course_id", columnList = "course_id")
}, uniqueConstraints = {
    @UniqueConstraint(name = "uk_course_student", columnNames = {"course_id", "student_id"})
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseStudent {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false, foreignKey = @ForeignKey(name = "fk_student_course"))
    private Course course;
    
    @Column(name = "student_id", nullable = false, length = 255)
    private String studentId;
    
    @Column(name = "student_name", nullable = false, length = 255)
    private String studentName;
    
    @Column(name = "department", length = 255)
    private String department;
    
    @Column(name = "class_name", length = 255)
    private String className;
    
    @Column(name = "sync_time")
    private LocalDateTime syncTime;
    
    @CreatedDate
    @Column(name = "create_time", nullable = false, updatable = false)
    private LocalDateTime createTime;
}
