package ec.edu.espe.usuarios.controller;

import ec.edu.espe.usuarios.dto.request.ChangePasswordRequest;
import ec.edu.espe.usuarios.dto.request.LoginRequest;
import ec.edu.espe.usuarios.dto.request.RegistroRequest;
import ec.edu.espe.usuarios.dto.response.TokenResponse;
import ec.edu.espe.usuarios.dto.response.UsuarioResponse;
import ec.edu.espe.usuarios.services.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/registro")
    public ResponseEntity<UsuarioResponse> registro(@Valid @RequestBody RegistroRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registro(request));
    }

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    // El refresh token viaja como "Authorization: Bearer <refreshToken>". Al ser
    // un JWT firmado con la misma clave HS256, el propio Resource Server
    // (JwtDecoder + TokenVersionValidationFilter) ya lo autentica antes de
    // llegar acá, aunque la ruta sea pública (permitAll solo evita exigir
    // autenticación, no impide que se procese un token si viene presente).
    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(@AuthenticationPrincipal Jwt refreshTokenJwt) {
        return ResponseEntity.ok(authService.refresh(refreshTokenJwt));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@AuthenticationPrincipal Jwt jwt) {
        authService.logout(UUID.fromString(jwt.getSubject()));
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/cambiar-password")
    public ResponseEntity<Void> cambiarPassword(@AuthenticationPrincipal Jwt jwt,
                                                 @Valid @RequestBody ChangePasswordRequest request) {
        authService.cambiarPassword(UUID.fromString(jwt.getSubject()), request.getCurrentPassword(), request.getNewPassword());
        return ResponseEntity.noContent().build();
    }
}
