package com.study_system.teaching.controller;

import com.study_system.entity.Message;
import com.study_system.entity.User;
import com.study_system.teaching.entity.Course;
import com.study_system.teaching.entity.CourseStudent;
import com.study_system.teaching.entity.Student;
import com.study_system.teaching.exception.ResourceNotFoundException;
import com.study_system.teaching.repository.CourseRepository;
import com.study_system.teaching.repository.StudentRepository;
import com.study_system.repository.MessageRepository;
import com.study_system.repository.UserRepository;
import com.study_system.security.AuthUser;
import com.study_system.security.ResourceAuthorizationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * 公告与通知消息控制器：支持教师发布教学公告、双端查看通知及已读状态持久化
 */
@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
@Slf4j
public class MessageController {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final Set<String> ALLOWED_TYPES = Set.of("system", "student", "qa");

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final StudentRepository studentRepository;
    private final ResourceAuthorizationService resourceAuthorizationService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getMessages(
            @RequestParam(required = false) String type) {
        long userId = getCurrentUserId();
        List<Message> entities = messageRepository.findByReceiverIdOrderBySentAtDesc(userId);
        List<Map<String, Object>> result = new ArrayList<>();

        for (Message msg : entities) {
            String mappedType = normalizeType(msg.getType());
            if (type != null && !"all".equalsIgnoreCase(type) && !mappedType.equalsIgnoreCase(type)) {
                continue;
            }
            result.add(toResponseMap(msg, mappedType));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * 教师发布课程公告或全员系统通知：按授课名册或全校学生账号投递至 message 表
     */
    @PostMapping
    @Transactional
    public ResponseEntity<Map<String, Object>> publishAnnouncement(@RequestBody Map<String, Object> body) {
        AuthUser currentUser = getCurrentAuthUser();
        String role = currentUser.getRole() == null ? "" : currentUser.getRole().trim().toUpperCase(Locale.ROOT);
        if (!"TEACHER".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("仅教师可发布教学公告");
        }

        String title = body.get("title") != null ? String.valueOf(body.get("title")).trim() : "";
        String content = body.get("content") != null ? String.valueOf(body.get("content")).trim() : "";
        if (title.isEmpty()) {
            throw new IllegalArgumentException("公告标题不能为空");
        }
        if (title.length() > 255) {
            throw new IllegalArgumentException("公告标题长度不能超过255个字符");
        }
        if (content.isEmpty()) {
            throw new IllegalArgumentException("公告正文不能为空");
        }

        String rawType = body.get("type") != null ? String.valueOf(body.get("type")).trim().toLowerCase(Locale.ROOT) : "system";
        String messageType = ALLOWED_TYPES.contains(rawType) ? rawType : "system";
        Long courseId = parseOptionalCourseId(body.get("courseId"));

        Set<Long> recipientUserIds = resolveRecipients(courseId);
        if (recipientUserIds.isEmpty()) {
            throw new IllegalArgumentException(
                    courseId != null ? "该课程暂未有已关联登录账号的选课学生，无法投递公告" : "当前暂无可投递公告的学生账号");
        }

        LocalDateTime now = LocalDateTime.now();
        List<Message> messagesToSave = new ArrayList<>();
        for (Long recipientId : recipientUserIds) {
            Message studentNotice = new Message();
            studentNotice.setSenderId(currentUser.getUserId());
            studentNotice.setReceiverId(recipientId);
            studentNotice.setTitle(title);
            studentNotice.setContent(content);
            studentNotice.setType(messageType);
            studentNotice.setStatus("unread");
            studentNotice.setSentAt(now);
            messagesToSave.add(studentNotice);
        }

        // 在教师个人通知流写入一条已读发件留存，方便教师端直观核验公告已发布且不增加未读数
        if (!recipientUserIds.contains(currentUser.getUserId())) {
            Message teacherReceipt = new Message();
            teacherReceipt.setSenderId(currentUser.getUserId());
            teacherReceipt.setReceiverId(currentUser.getUserId());
            teacherReceipt.setTitle("[已发布] " + title);
            teacherReceipt.setContent(content);
            teacherReceipt.setType(messageType);
            teacherReceipt.setStatus("read");
            teacherReceipt.setSentAt(now);
            teacherReceipt.setReadAt(now);
            messagesToSave.add(teacherReceipt);
        }

        messageRepository.saveAll(messagesToSave);
        log.info("Teacher {} published announcement '{}' to {} recipients (courseId={})",
                currentUser.getUserId(), title, recipientUserIds.size(), courseId);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("title", title);
        response.put("recipientCount", recipientUserIds.size());
        response.put("sentAt", now.format(TIME_FORMATTER));
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id) {
        long userId = getCurrentUserId();
        Message message = messageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("消息不存在: " + id));
        if (!Objects.equals(message.getReceiverId(), userId)) {
            throw new AccessDeniedException("无权修改他人消息状态");
        }
        if (!"read".equalsIgnoreCase(message.getStatus())) {
            message.setStatus("read");
            message.setReadAt(LocalDateTime.now());
            messageRepository.save(message);
        }
        return ResponseEntity.ok().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead() {
        long userId = getCurrentUserId();
        List<Message> unreadMessages = messageRepository.findByReceiverIdAndStatus(userId, "unread");
        LocalDateTime now = LocalDateTime.now();
        for (Message msg : unreadMessages) {
            msg.setStatus("read");
            msg.setReadAt(now);
        }
        messageRepository.saveAll(unreadMessages);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Integer>> getUnreadCount() {
        long userId = getCurrentUserId();
        List<Message> unreadMessages = messageRepository.findByReceiverIdAndStatus(userId, "unread");
        int systemCount = 0;
        int studentCount = 0;
        int qaCount = 0;

        for (Message msg : unreadMessages) {
            String mappedType = normalizeType(msg.getType());
            if ("qa".equals(mappedType)) {
                qaCount++;
            } else if ("student".equals(mappedType)) {
                studentCount++;
            } else {
                systemCount++;
            }
        }

        Map<String, Integer> count = new HashMap<>();
        count.put("total", unreadMessages.size());
        count.put("system", systemCount);
        count.put("student", studentCount);
        count.put("qa", qaCount);
        return ResponseEntity.ok(count);
    }

    private Set<Long> resolveRecipients(Long courseId) {
        Set<Long> recipientUserIds = new LinkedHashSet<>();
        if (courseId != null) {
            resourceAuthorizationService.assertCourseOwnerOrAdmin(courseId);
            Course course = courseRepository.findById(courseId)
                    .orElseThrow(() -> new ResourceNotFoundException("课程不存在: " + courseId));
            for (CourseStudent cs : course.getStudents()) {
                Long resolvedUserId = studentRepository.findByStudentId(cs.getStudentId())
                        .map(Student::getUserId)
                        .orElseGet(() -> userRepository.findByUsername(cs.getStudentId())
                                .map(User::getId)
                                .orElse(null));
                if (resolvedUserId != null) {
                    recipientUserIds.add(resolvedUserId);
                }
            }
            return recipientUserIds;
        }

        for (User studentUser : userRepository.findByRoleIgnoreCase("STUDENT")) {
            if (studentUser.getStatus() == null || "ACTIVE".equalsIgnoreCase(studentUser.getStatus())) {
                recipientUserIds.add(studentUser.getId());
            }
        }
        return recipientUserIds;
    }

    private static Long parseOptionalCourseId(Object rawCourseId) {
        if (rawCourseId == null) {
            return null;
        }
        String text = String.valueOf(rawCourseId).trim();
        if (text.isEmpty()) {
            return null;
        }
        try {
            long parsed = Long.parseLong(text);
            if (parsed <= 0) {
                throw new IllegalArgumentException("课程编号必须为正整数");
            }
            return parsed;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("课程编号格式非法: " + text);
        }
    }

    private Map<String, Object> toResponseMap(Message msg, String mappedType) {
        String senderName = userRepository.findById(msg.getSenderId())
                .map(u -> u.getRealName() != null && !u.getRealName().isBlank() ? u.getRealName() : u.getUsername())
                .orElse("系统通知");

        String summary = (msg.getTitle() != null && !msg.getTitle().isBlank())
                ? msg.getTitle() + "：" + msg.getContent()
                : msg.getContent();

        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", String.valueOf(msg.getId()));
        item.put("sender", senderName);
        item.put("title", msg.getTitle());
        item.put("content", summary);
        item.put("time", msg.getSentAt() != null ? msg.getSentAt().format(TIME_FORMATTER) : "");
        item.put("isRead", "read".equalsIgnoreCase(msg.getStatus()));
        item.put("type", mappedType);
        return item;
    }

    private static String normalizeType(String rawType) {
        if (rawType == null) {
            return "system";
        }
        if ("course".equalsIgnoreCase(rawType) || "student".equalsIgnoreCase(rawType)) {
            return "student";
        }
        if ("qa".equalsIgnoreCase(rawType)) {
            return "qa";
        }
        return "system";
    }

    private static long getCurrentUserId() {
        return getCurrentAuthUser().getUserId();
    }

    private static AuthUser getCurrentAuthUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthUser authUser) {
            return authUser;
        }
        throw new AccessDeniedException("未登录或凭证失效");
    }
}
