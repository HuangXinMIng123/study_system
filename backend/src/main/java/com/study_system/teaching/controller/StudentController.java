package com.study_system.teaching.controller;

import com.study_system.security.ResourceAuthorizationService;
import com.study_system.teaching.dto.StudentDTO;
import com.study_system.teaching.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 学生控制器
 */
@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
@Slf4j
public class StudentController {

    private final StudentService studentService;
    private final ResourceAuthorizationService resourceAuthorizationService;
    
    /**
     * 创建学生
     */
    @PostMapping
    public ResponseEntity<StudentDTO> createStudent(@Valid @RequestBody StudentDTO studentDTO) {
        log.info("创建学生: studentId={}, name={}", studentDTO.getStudentId(), studentDTO.getName());
        StudentDTO created = studentService.createStudent(studentDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
    
    /**
     * 批量创建学生
     */
    @PostMapping("/batch")
    public ResponseEntity<List<StudentDTO>> createStudentsBatch(@Valid @RequestBody List<StudentDTO> students) {
        log.info("批量创建学生: count={}", students.size());
        List<StudentDTO> created = studentService.createStudentsBatch(students);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
    
    /**
     * 获取所有学生
     */
    @GetMapping
    public ResponseEntity<List<StudentDTO>> getAllStudents() {
        List<StudentDTO> students = studentService.getAllStudents();
        return ResponseEntity.ok(students);
    }
    
    /**
     * 获取学生详情
     */
    @GetMapping("/{id}")
    public ResponseEntity<StudentDTO> getStudentById(@PathVariable Long id) {
        StudentDTO student = studentService.getStudentById(id);
        return ResponseEntity.ok(student);
    }
    
    /**
     * 根据学号获取学生
     */
    @GetMapping("/by-student-id/{studentId}")
    public ResponseEntity<StudentDTO> getStudentByStudentId(@PathVariable String studentId) {
        StudentDTO student = studentService.getStudentByStudentId(studentId);
        return ResponseEntity.ok(student);
    }
    
    /**
     * 更新学生信息
     */
    @PutMapping("/{id}")
    public ResponseEntity<StudentDTO> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody StudentDTO studentDTO) {
        StudentDTO updated = studentService.updateStudent(id, studentDTO);
        return ResponseEntity.ok(updated);
    }
    
    /**
     * 删除学生
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable Long id) {
        studentService.deleteStudent(id);
        return ResponseEntity.noContent().build();
    }
    
    /**
     * 添加学生到课程
     */
    @PostMapping("/{studentId}/courses/{courseId}")
    public ResponseEntity<Void> addStudentToCourse(
            @PathVariable Long studentId,
            @PathVariable Long courseId) {
        resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
        studentService.addStudentToCourse(courseId, studentId);
        return ResponseEntity.ok().build();
    }

    /**
     * 从课程移除学生
     */
    @DeleteMapping("/{studentId}/courses/{courseId}")
    public ResponseEntity<Void> removeStudentFromCourse(
            @PathVariable Long studentId,
            @PathVariable Long courseId) {
        resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
        studentService.removeStudentFromCourse(courseId, studentId);
        return ResponseEntity.noContent().build();
    }
}
