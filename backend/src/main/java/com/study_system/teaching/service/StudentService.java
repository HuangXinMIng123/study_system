package com.study_system.teaching.service;

import com.study_system.teaching.dto.StudentDTO;

import java.util.List;

/**
 * 学生服务接口
 */
public interface StudentService {
    
    /**
     * 创建学生
     */
    StudentDTO createStudent(StudentDTO studentDTO);
    
    /**
     * 批量创建学生
     */
    List<StudentDTO> createStudentsBatch(List<StudentDTO> students);
    
    /**
     * 获取学生详情
     */
    StudentDTO getStudentById(Long id);
    
    /**
     * 根据学号获取学生
     */
    StudentDTO getStudentByStudentId(String studentId);
    
    /**
     * 获取所有学生
     */
    List<StudentDTO> getAllStudents();
    
    /**
     * 更新学生信息
     */
    StudentDTO updateStudent(Long id, StudentDTO studentDTO);
    
    /**
     * 删除学生
     */
    void deleteStudent(Long id);
    
    /**
     * 添加学生到课程
     */
    void addStudentToCourse(Long courseId, Long studentId);
    
    /**
     * 从课程移除学生
     */
    void removeStudentFromCourse(Long courseId, Long studentId);
}
