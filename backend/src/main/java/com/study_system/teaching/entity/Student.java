package com.study_system.teaching.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * 学生名册实体
 */
@Entity
@Table(name = "student", indexes = {
    @Index(name = "idx_student_id", columnList = "student_id", unique = true)
})
@EntityListeners(AuditingEntityListener.class)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false, unique = true, length = 255)
    private String studentId;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "class_name", length = 255)
    private String className;

    @Column(name = "major", length = 255)
    private String major;

    @Column(name = "grade", length = 255)
    private String grade;

    @Column(name = "user_id", unique = true)
    private Long userId;

    @CreatedDate
    @Column(name = "create_time", nullable = false, updatable = false)
    private LocalDateTime createTime;

    @LastModifiedDate
    @Column(name = "update_time", nullable = false)
    private LocalDateTime updateTime;
}
