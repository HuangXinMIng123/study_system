package com.study_system;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * 密码哈希生成器
 * 用于生成BCrypt密码哈希
 */
public class PasswordHashGenerator {
    public static void main(String[] args) {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        
        String password = "admin123";
        String hash = encoder.encode(password);
        
        System.out.println("Password: " + password);
        System.out.println("BCrypt Hash: " + hash);
        System.out.println();
        
        // 验证哈希
        boolean matches = encoder.matches(password, hash);
        System.out.println("Verification: " + (matches ? "SUCCESS" : "FAILED"));
        
        // 生成SQL更新语句
        System.out.println("\nSQL Update Statement:");
        System.out.println("UPDATE `user` SET `password` = '" + hash + "' WHERE `username` IN ('admin', 'teacher1', 'student1');");
    }
}
