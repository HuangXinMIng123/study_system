package com.study_system.teaching.service.impl;

import com.study_system.teaching.dto.StudentDTO;
import com.study_system.teaching.entity.CourseStudent;
import com.study_system.teaching.entity.Student;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.teaching.repository.StudentRepository;
import com.study_system.teaching.service.StudentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * 学生名册与课程选课关系服务实现
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    @Override
    @Transactional
    public StudentDTO createStudent(StudentDTO studentDTO) {
        if (studentRepository.existsByStudentId(studentDTO.getStudentId())) {
            throw new IllegalArgumentException("学号已存在: " + studentDTO.getStudentId());
        }
        Student student = convertToEntity(studentDTO);
        Student saved = studentRepository.save(student);
        log.info("创建学生档案成功: id={}, studentId={}", saved.getId(), saved.getStudentId());
        return convertToDTO(saved);
    }

    @Override
    @Transactional
    public List<StudentDTO> createStudentsBatch(List<StudentDTO> students) {
        return students.stream()
                .map(this::createStudent)
                .collect(Collectors.toList());
    }

    @Override
    public StudentDTO getStudentById(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("学生不存在: " + id));
        return convertToDTO(student);
    }

    @Override
    public StudentDTO getStudentByStudentId(String studentId) {
        Student student = studentRepository.findByStudentId(studentId)
                .orElseThrow(() -> new IllegalArgumentException("学生不存在: " + studentId));
        return convertToDTO(student);
    }

    @Override
    public List<StudentDTO> getAllStudents() {
        return studentRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public StudentDTO updateStudent(Long id, StudentDTO studentDTO) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("学生不存在: " + id));

        if (studentDTO.getName() != null) {
            student.setName(studentDTO.getName().trim());
        }
        if (studentDTO.getClassName() != null) {
            student.setClassName(studentDTO.getClassName().trim());
        }
        if (studentDTO.getMajor() != null) {
            student.setMajor(studentDTO.getMajor().trim());
        }
        if (studentDTO.getGrade() != null) {
            student.setGrade(studentDTO.getGrade().trim());
        }

        Student updated = studentRepository.save(student);
        log.info("更新学生档案成功: id={}", id);
        return convertToDTO(updated);
    }

    @Override
    @Transactional
    public void deleteStudent(Long id) {
        if (!studentRepository.existsById(id)) {
            throw new IllegalArgumentException("学生不存在: " + id);
        }
        studentRepository.deleteById(id);
        log.info("删除学生档案完成: id={}", id);
    }

    @Override
    @Transactional
    public void addStudentToCourse(Long courseId, Long studentId) {
        var course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("课程不存在: " + courseId));
        var student = studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("学生不存在: " + studentId));

        // 同一课程按学号去重，避免重复加入选课名册
        boolean exists = course.getStudents().stream()
                .anyMatch(cs -> cs.getStudentId().equals(student.getStudentId()));
        if (exists) {
            throw new IllegalArgumentException("该学生已加入本课程，请勿重复添加");
        }

        CourseStudent courseStudent = new CourseStudent();
        courseStudent.setCourse(course);
        courseStudent.setStudentId(student.getStudentId());
        courseStudent.setStudentName(student.getName());
        courseStudent.setDepartment(student.getMajor());
        courseStudent.setClassName(student.getClassName());
        course.getStudents().add(courseStudent);

        courseRepository.save(course);
        log.info("加入课程成功: courseId={}, studentNo={}", courseId, student.getStudentId());
    }

    @Override
    @Transactional
    public void removeStudentFromCourse(Long courseId, Long studentId) {
        var course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("课程不存在: " + courseId));
        // course_student.student_id 存业务学号，需先查出 Student 实体后再按学号匹配移除
        var student = studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("学生不存在: " + studentId));

        boolean removed = course.getStudents().removeIf(cs -> cs.getStudentId().equals(student.getStudentId()));
        if (!removed) {
            throw new IllegalArgumentException("该学生不在当前课程名册中");
        }
        courseRepository.save(course);
        log.info("退课移除学生成功: courseId={}, studentNo={}", courseId, student.getStudentId());
    }

    private StudentDTO convertToDTO(Student student) {
        StudentDTO dto = new StudentDTO();
        dto.setId(student.getId());
        dto.setStudentId(student.getStudentId());
        dto.setName(student.getName());
        dto.setClassName(student.getClassName());
        dto.setMajor(student.getMajor());
        dto.setGrade(student.getGrade());
        dto.setCreateTime(student.getCreateTime());
        dto.setUpdateTime(student.getUpdateTime());
        return dto;
    }

    private Student convertToEntity(StudentDTO dto) {
        Student student = new Student();
        student.setStudentId(dto.getStudentId().trim());
        student.setName(dto.getName().trim());
        student.setClassName(dto.getClassName());
        student.setMajor(dto.getMajor());
        student.setGrade(dto.getGrade());
        return student;
    }
}
