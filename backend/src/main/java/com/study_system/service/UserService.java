package com.study_system.service;

import com.study_system.dto.LoginRequest;
import com.study_system.dto.UserDTO;
import com.study_system.entity.User;
import com.study_system.teaching.entity.Course;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.*;

/**
 * 账号认证与教师当日授课排期查询服务
 */
@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    public UserDTO login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("用户名或密码错误"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("用户名或密码错误");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new RuntimeException("账号已被禁用");
        }
        return convertToDTO(user);
    }

    public UserDTO getUserById(long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        return convertToDTO(user);
    }

    /**
     * 查询教师当日课程安排；若当天无明确星期排课，回退展示该教师已发布课程以便管理操作
     */
    public List<Map<String, Object>> getTodayCourses(long teacherId) {
        List<Course> allCourses = courseRepository.findByTeacherId(teacherId);
        DayOfWeek today = LocalDate.now().getDayOfWeek();
        int todayValue = today.getValue();

        List<Map<String, Object>> result = new ArrayList<>();
        for (Course course : allCourses) {
            if (course.getWeekDay() != null && course.getWeekDay() == todayValue
                    && "PUBLISHED".equalsIgnoreCase(course.getStatus())) {
                result.add(buildCourseSummary(course));
            }
        }

        if (result.isEmpty()) {
            for (Course course : allCourses) {
                if ("PUBLISHED".equalsIgnoreCase(course.getStatus())
                        || "active".equalsIgnoreCase(course.getStatus())) {
                    result.add(buildCourseSummary(course));
                }
            }
        }
        return result;
    }

    private Map<String, Object> buildCourseSummary(Course course) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", course.getId());
        map.put("name", course.getName());
        map.put("courseCode", course.getCourseCode());
        map.put("semester", course.getSemester());
        map.put("weekDay", course.getWeekDay());
        map.put("startTime", course.getStartTime() != null ? course.getStartTime().toString() : null);
        map.put("endTime", course.getEndTime() != null ? course.getEndTime().toString() : null);
        map.put("classroom", course.getClassroom());
        map.put("status", course.getStatus());
        Long studentCount = courseRepository.countStudentsByCourseId(course.getId());
        map.put("studentCount", studentCount != null ? studentCount : 0);
        return map;
    }

    private UserDTO convertToDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setRealName(user.getRealName());
        dto.setRole(user.getRole());
        dto.setStatus(user.getStatus());
        return dto;
    }
}
