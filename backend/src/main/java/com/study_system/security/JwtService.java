package com.study_system.security;

import com.study_system.dto.UserDTO;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

/**
 * 基于 HMAC-SHA256 的教学系统 JWT 签发与校验服务
 */
@Service
public class JwtService {

    @Value("${security.jwt.secret}")
    private String secret;

    @Value("${security.jwt.expiration-seconds:86400}")
    private long expirationSeconds;

    @PostConstruct
    void validateSigningSecret() {
        if (secret == null || secret.isBlank() || "change-me-in-production".equals(secret)) {
            throw new IllegalStateException("未配置有效的 JWT 签名密钥 security.jwt.secret");
        }
    }

    public String generateToken(UserDTO user) {
        long now = Instant.now().getEpochSecond();
        long exp = now + expirationSeconds;

        String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
        String payloadJson = "{" +
                "\"sub\":\"" + safe(user.getUsername()) + "\"," +
                "\"uid\":" + (user.getId() == null ? 0 : user.getId()) + "," +
                "\"role\":\"" + safe(user.getRole()) + "\"," +
                "\"iat\":" + now + "," +
                "\"exp\":" + exp +
                "}";

        String header = base64Url(headerJson.getBytes(StandardCharsets.UTF_8));
        String payload = base64Url(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = header + "." + payload;
        String signature = hmacSha256(signingInput, secret);
        return signingInput + "." + signature;
    }

    public JwtClaims verify(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = hmacSha256(signingInput, secret);
        if (!constantTimeEquals(expectedSig, parts[2])) {
            return null;
        }

        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        Map<String, Object> payload = JsonUtil.parseJsonToMap(payloadJson);
        if (payload == null) {
            return null;
        }

        long exp = toLong(payload.get("exp"));
        if (exp > 0 && Instant.now().getEpochSecond() > exp) {
            return null;
        }

        JwtClaims claims = new JwtClaims();
        claims.setUsername((String) payload.get("sub"));
        claims.setUserId(toLong(payload.get("uid")));
        claims.setRole((String) payload.get("role"));
        return claims;
    }

    private static String safe(String v) {
        return v == null ? "" : v.replace("\"", "\\\"");
    }

    private static long toLong(Object v) {
        if (v == null) {
            return 0;
        }
        if (v instanceof Number n) {
            return n.longValue();
        }
        try {
            return Long.parseLong(String.valueOf(v));
        } catch (Exception e) {
            return 0;
        }
    }

    private static String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return base64Url(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new RuntimeException("Failed to sign JWT", e);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null || a.length() != b.length()) {
            return false;
        }
        int result = 0;
        for (int i = 0; i < a.length(); i++) {
            result |= a.charAt(i) ^ b.charAt(i);
        }
        return result == 0;
    }
}
