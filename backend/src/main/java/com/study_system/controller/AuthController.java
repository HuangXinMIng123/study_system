package com.study_system.controller;

import com.study_system.common.Result;
import com.study_system.dto.LoginRequest;
import com.study_system.dto.UserDTO;
import com.study_system.security.JwtService;
import com.study_system.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @Autowired
    private JwtService jwtService;

    @PostMapping("/login")
    public Result<UserDTO> login(@RequestBody LoginRequest request) {
        try {
            UserDTO user = userService.login(request);
            user.setToken(jwtService.generateToken(user));
            return Result.ok(user);
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/current")
    public Result<UserDTO> getCurrentUser() {
        try {
            org.springframework.security.core.Authentication auth =
                    org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof com.study_system.security.AuthUser) {
                com.study_system.security.AuthUser authUser = (com.study_system.security.AuthUser) auth.getPrincipal();
                UserDTO user = userService.getUserById(authUser.getUserId());
                return Result.ok(user);
            }
            return Result.fail("未登录");
        } catch (Exception e) {
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping("/logout")
    public Result<Void> logout() {
        return Result.ok();
    }
}
