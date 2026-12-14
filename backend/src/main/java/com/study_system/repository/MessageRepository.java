package com.study_system.repository;

import com.study_system.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByReceiverIdOrderBySentAtDesc(Long receiverId);

    List<Message> findByReceiverIdAndStatus(Long receiverId, String status);
}
