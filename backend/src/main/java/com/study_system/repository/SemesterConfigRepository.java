package com.study_system.repository;

import com.study_system.entity.SemesterConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface SemesterConfigRepository extends JpaRepository<SemesterConfig, Long> {

    List<SemesterConfig> findByTeacherIdOrderByCreateTimeDesc(Long teacherId);

    Optional<SemesterConfig> findFirstByTeacherIdAndStatusOrderByCreateTimeDesc(Long teacherId, String status);
}
