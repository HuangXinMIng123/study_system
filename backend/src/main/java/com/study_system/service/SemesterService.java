package com.study_system.service;

import com.study_system.entity.SemesterConfig;
import com.study_system.repository.SemesterConfigRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * 学期配置服务层
 * 
 * 文件作用：处理学期配置的基础存取，以及根据当前日期动态计算当前学期状态和周次。
 */
@Service
public class SemesterService {

    @Autowired
    private SemesterConfigRepository semesterConfigRepository;

    /**
     * 获取教师当前活跃的学期配置
     */
    public Optional<SemesterConfig> getActiveSemester(Long teacherId) {
        return semesterConfigRepository.findFirstByTeacherIdAndStatusOrderByCreateTimeDesc(teacherId, "ACTIVE");
    }

    /**
     * 创建或更新学期配置
     */
    public SemesterConfig saveSemester(SemesterConfig config) {
        return semesterConfigRepository.save(config);
    }

    /**
     * 计算学期信息（当前周次、是否在学期中等）
     */
    public Map<String, Object> getSemesterInfo(Long teacherId) {
        Map<String, Object> info = new HashMap<>();
        Optional<SemesterConfig> opt = getActiveSemester(teacherId);

        if (opt.isEmpty()) {
            info.put("configured", false);
            info.put("message", "尚未配置学期信息，请先配置学期起止时间");
            return info;
        }

        SemesterConfig config = opt.get();
        LocalDate today = LocalDate.now();
        LocalDate startDate = config.getStartDate();
        LocalDate endDate = startDate.plusWeeks(config.getTotalWeeks());

        info.put("configured", true);
        info.put("id", config.getId());
        info.put("semesterName", config.getSemesterName());
        info.put("startDate", startDate.toString());
        info.put("endDate", endDate.toString());
        info.put("totalWeeks", config.getTotalWeeks());

        // 对比当前系统日期与学期起止时间，推算开学前、当前教学周次或已结束状态
        if (today.isBefore(startDate)) {
            long daysUntil = ChronoUnit.DAYS.between(today, startDate);
            info.put("status", "NOT_STARTED");
            info.put("message", "学期尚未开始，距离开学还有 " + daysUntil + " 天");
            info.put("currentWeek", 0);
        } else if (today.isAfter(endDate)) {
            info.put("status", "ENDED");
            info.put("message", "学期已结束");
            info.put("currentWeek", config.getTotalWeeks());
        } else {
            long daysPassed = ChronoUnit.DAYS.between(startDate, today);
            int currentWeek = (int) (daysPassed / 7) + 1;
            info.put("status", "IN_PROGRESS");
            info.put("currentWeek", currentWeek);
            info.put("message", config.getSemesterName() + " • 第" + currentWeek + "周");
        }

        return info;
    }
}
