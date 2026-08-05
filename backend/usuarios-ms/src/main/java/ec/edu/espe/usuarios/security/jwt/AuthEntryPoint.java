package ec.edu.espe.usuarios.security.jwt;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class AuthEntryPoint implements AuthenticationEntryPoint {

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                          AuthenticationException authException) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String message = authException.getMessage() == null ? "No autenticado" : authException.getMessage().replace("\"", "'");
        String body = "{\"message\":\"" + message + "\",\"status\":401,\"timestamp\":\"" + java.time.LocalDateTime.now()
                + "\",\"path\":\"" + request.getRequestURI() + "\"}";
        response.getWriter().write(body);
    }
}
