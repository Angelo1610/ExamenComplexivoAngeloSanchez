package ec.edu.espe.usuarios.security.jwt;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.List;
import java.util.UUID;

/**
 * Emisión y parseo de JWT (HS256) con jjwt. La MISMA clave (app.jwt.secret)
 * se usa acá para firmar y en SecurityConfig (NimbusJwtDecoder) para validar,
 * ya que ambos representan el mismo secreto compartido HMAC entre los tres
 * microservicios del sistema.
 */
@Component
@Slf4j
public class JwtUtils {

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.access-expiration-ms}")
    private long accessTokenExpiresInMs;

    @Value("${app.jwt.refresh-expiration-ms}")
    private long refreshTokenExpiresInMs;

    private SecretKey getSecretKey() {
        byte[] keyBytes = Decoders.BASE64.decode(jwtSecret);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateAccessToken(UUID usuarioId, String username, long tokenVersion, List<String> roles) {
        return buildToken(usuarioId, username, tokenVersion, roles, accessTokenExpiresInMs);
    }

    public String generateRefreshToken(UUID usuarioId, String username, long tokenVersion, List<String> roles) {
        return buildToken(usuarioId, username, tokenVersion, roles, refreshTokenExpiresInMs);
    }

    private String buildToken(UUID usuarioId, String username, long tokenVersion, List<String> roles, long expirationMs) {
        return Jwts.builder()
                .subject(usuarioId.toString())
                .claim("username", username)
                .claim("version", tokenVersion)
                .claim("roles", roles)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(getSecretKey())
                .compact();
    }

    public boolean validateToken(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            log.error("Token inválido: {}", e.getMessage());
            return false;
        }
    }

    public UUID getUserIdFromToken(String token) {
        return UUID.fromString(parseClaims(token).getSubject());
    }

    public String getUsernameFromToken(String token) {
        return parseClaims(token).get("username", String.class);
    }

    public Long getTokenVersionFromToken(String token) {
        return parseClaims(token).get("version", Long.class);
    }

    @SuppressWarnings("unchecked")
    public List<String> getRolesFromToken(String token) {
        return (List<String>) parseClaims(token).get("roles", List.class);
    }

    private Claims parseClaims(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(getSecretKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (ExpiredJwtException e) {
            throw e;
        }
    }
}
