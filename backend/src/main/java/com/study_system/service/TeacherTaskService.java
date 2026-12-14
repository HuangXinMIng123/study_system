package com.study_system.service;

import com.study_system.entity.TeacherTask;
import com.study_system.repository.TeacherTaskRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TeacherTaskService {

    @Autowired
    private TeacherTaskRepository taskRepository;

    public List<TeacherTask> getTasksByTeacher(Long teacherId) {
        return taskRepository.findByTeacherIdOrderByCreateTimeDesc(teacherId);
    }

    public List<TeacherTask> getPendingTasks(Long teacherId) {
        return taskRepository.findByTeacherIdAndStatusOrderByCreateTimeDesc(teacherId, "pending");
    }

    public TeacherTask createTask(TeacherTask task) {
        return taskRepository.save(task);
    }

    public TeacherTask updateTask(Long taskId, TeacherTask updated) {
        TeacherTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("任务不存在"));
        if (updated.getTitle() != null) task.setTitle(updated.getTitle());
        if (updated.getDescription() != null) task.setDescription(updated.getDescription());
        if (updated.getDeadline() != null) task.setDeadline(updated.getDeadline());
        if (updated.getPriority() != null) task.setPriority(updated.getPriority());
        if (updated.getStatus() != null) task.setStatus(updated.getStatus());
        return taskRepository.save(task);
    }

    public TeacherTask completeTask(Long taskId) {
        TeacherTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("任务不存在"));
        task.setStatus("completed");
        return taskRepository.save(task);
    }

    public void deleteTask(Long taskId) {
        taskRepository.deleteById(taskId);
    }
}
