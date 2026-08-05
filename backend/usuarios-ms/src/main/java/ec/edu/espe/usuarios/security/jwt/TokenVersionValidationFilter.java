package ec.edu.espe.usuarios.security.jwt;

import ec.edu.espe.usuarios.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Revocación instantánea de tokens vía tokenVersion.
 *
 * Por qué esto es un OncePerRequestFilter y no un OAuth2TokenValidator custom:
 * el mecanismo declarativo de Resource Server (JwtDecoder + validadores)
 * está pensado para validaciones "puras" del propio JWT (firma, exp, nbf,
 * issuer...) y Spring compone esos validadores de forma síncrona y sin
 * inyección de dependencias transaccionales; hacer un lookup a la base de
 * datos dentro de un OAuth2TokenValidator es forzado y complica el testing
 * y el manejo de errores (los validadores solo pueden devolver
 * OAuth2TokenValidatorResult, no lanzar excepciones de negocio). En cambio,
 * como filtro registrado DESPUÉS de BearerTokenAuthenticationFilter, ya
 * tenemos el Jwt autenticado en el SecurityContext y podemos hacer la
 * consulta a Usuario con las herramientas normales de Spring Data, limpiar
 * el contexto si la versión no coincide, y dejar que el AuthorizationFilter
 * (que corre después) rechace la petición como no autenticada -> 401 vía
 * AuthenticationEntryPoint.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TokenVersionValidationFilter extends OncePerRequestFilter {

    private final UsuarioRepository usuarioRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
            boolean revoked = true;
            try {
                UUID usuarioId = UUID.fromString(jwt.getSubject());
                Long tokenVersionClaim = jwt.getClaim("version");
                revoked = usuarioRepository.findById(usuarioId)
                        .map(usuario -> tokenVersionClaim == null || usuario.getTokenVersion() != tokenVersionClaim)
                        .orElse(true);
            } catch (IllegalArgumentException e) {
                log.warn("Claim 'sub' del JWT no es un UUID válido: {}", jwt.getSubject());
            }

            if (revoked) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }
}
