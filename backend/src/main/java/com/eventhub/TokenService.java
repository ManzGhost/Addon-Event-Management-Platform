package com.eventhub;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

@Service
public class TokenService {
    @Value("${app.jwt.secret}") private String secret;
    @Value("${app.jwt.expiration-ms:86400000}") private long expiration;

    private SecretKey key() {
        String value = secret == null ? "" : secret.trim();
        if (value.length() < 32) throw new IllegalStateException("JWT_SECRET must contain at least 32 characters.");
        return Keys.hmacShaKeyFor(value.getBytes(StandardCharsets.UTF_8));
    }

    public String create(String subject, String role, String email, String organizationId) {
        var builder = Jwts.builder().subject(subject).claim("role", role).claim("email", email)
            .issuedAt(new Date()).expiration(new Date(System.currentTimeMillis()+expiration));
        if (organizationId != null) builder.claim("organizationId", organizationId);
        return builder.signWith(key()).compact();
    }

    public Map<String,Object> verify(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(key()).build().parseSignedClaims(token).getPayload();
            return Map.of("sub", c.getSubject(), "role", c.get("role", String.class),
                "email", c.get("email", String.class), "organizationId", c.get("organizationId", String.class) == null ? "" : c.get("organizationId", String.class));
        } catch (Exception e) { return null; }
    }
}
