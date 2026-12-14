package com.study_system.security;

public class AuthUser {

    private final long userId;
    private final String username;
    private final String role;

    public AuthUser(long userId, String username, String role) {
        this.userId = userId;
        this.username = username;
        this.role = role;
    }

    public long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }
}
