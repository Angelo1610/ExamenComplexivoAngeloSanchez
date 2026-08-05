package ec.edu.espe.usuarios.services;

import ec.edu.espe.usuarios.dto.request.LoginRequest;
import ec.edu.espe.usuarios.dto.request.RegistroRequest;
import ec.edu.espe.usuarios.dto.response.TokenResponse;
import ec.edu.espe.usuarios.dto.response.UsuarioResponse;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.UUID;

public interface AuthService {
    UsuarioResponse registro(RegistroRequest request);
    TokenResponse login(LoginRequest request);
    TokenResponse refresh(Jwt refreshTokenJwt);
    void logout(UUID usuarioId);
    void cambiarPassword(UUID usuarioId, String currentPassword, String newPassword);
}
