package ec.edu.espe.usuarios.services.impl;

import ec.edu.espe.usuarios.dto.request.LoginRequest;
import ec.edu.espe.usuarios.dto.request.RegistroRequest;
import ec.edu.espe.usuarios.dto.response.LoginUserResponse;
import ec.edu.espe.usuarios.dto.response.TokenResponse;
import ec.edu.espe.usuarios.dto.response.UsuarioResponse;
import ec.edu.espe.usuarios.entity.Cliente;
import ec.edu.espe.usuarios.entity.EstadoGeneral;
import ec.edu.espe.usuarios.entity.Rol;
import ec.edu.espe.usuarios.entity.Usuario;
import ec.edu.espe.usuarios.entity.UsuarioRol;
import ec.edu.espe.usuarios.entity.UsuarioRolId;
import ec.edu.espe.usuarios.exception.BadRequestException;
import ec.edu.espe.usuarios.exception.BusinessException;
import ec.edu.espe.usuarios.exception.NotFoundException;
import ec.edu.espe.usuarios.repository.ClienteRepository;
import ec.edu.espe.usuarios.repository.RolRepository;
import ec.edu.espe.usuarios.repository.UsuarioRepository;
import ec.edu.espe.usuarios.security.jwt.JwtUtils;
import ec.edu.espe.usuarios.services.AuthService;
import ec.edu.espe.usuarios.services.CredentialGeneratorService;
import ec.edu.espe.usuarios.services.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthServiceImpl implements AuthService {

    // Nombre canónico (minúsculas) del rol asignado a todo usuario que se
    // auto-registra. Debe coincidir exactamente con el valor sembrado por
    // DataSeeder y con lo que esperan los guards de los servicios NestJS
    // (roles.map(r => r.toLowerCase())).
    private static final String ROL_CLIENTE = "cliente";

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final ClienteRepository clienteRepository;
    private final CredentialGeneratorService credentialGeneratorService;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Override
    public UsuarioResponse registro(RegistroRequest request) {
        if (usuarioRepository.existsByDni(request.getDni())) {
            throw new BusinessException("El DNI ya está registrado");
        }
        if (usuarioRepository.existsByCorreoElectronico(request.getCorreoElectronico())) {
            throw new BusinessException("El correo electrónico ya está registrado");
        }

        Rol rolCliente = rolRepository.findByNombre(ROL_CLIENTE)
                .orElseThrow(() -> new IllegalStateException("Rol '" + ROL_CLIENTE + "' no configurado; revise el DataSeeder"));

        String username = credentialGeneratorService.generarUsername(request.getPrimerNombre(), request.getApellido());
        String tempPassword = credentialGeneratorService.generarPasswordTemporal();

        Usuario usuario = Usuario.builder()
                .primerNombre(request.getPrimerNombre())
                .segundoNombre(request.getSegundoNombre())
                .apellido(request.getApellido())
                .dni(request.getDni())
                .nacionalidad(request.getNacionalidad())
                .direccion(request.getDireccion())
                .telefono(request.getTelefono())
                .correoElectronico(request.getCorreoElectronico())
                .username(username)
                .passwordHash(passwordEncoder.encode(tempPassword))
                .estado(EstadoGeneral.ACTIVO)
                .build();

        // Se guarda primero SIN roles para que Hibernate le asigne el UUID; solo
        // con un usuario.getId() real se puede construir el UsuarioRolId
        // (usuarioId, rolId) embebido. Luego se guarda de nuevo para que
        // cascade=ALL persista la fila usuario_rol.
        usuario = usuarioRepository.save(usuario);

        usuario.getUsuarioRoles().add(UsuarioRol.builder()
                .id(new UsuarioRolId(usuario.getId(), rolCliente.getId()))
                .usuario(usuario)
                .rol(rolCliente)
                .estado(EstadoGeneral.ACTIVO)
                .build());

        usuario = usuarioRepository.save(usuario);

        Cliente cliente = Cliente.builder()
                .usuario(usuario)
                .build();
        clienteRepository.save(cliente);

        emailService.enviarCredencialesAcceso(usuario.getCorreoElectronico(), username, tempPassword);

        return mapToUsuarioResponse(usuario);
    }

    @Override
    public TokenResponse login(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Usuario o contraseña incorrectos"));

        if (!passwordEncoder.matches(request.getPassword(), usuario.getPasswordHash())) {
            throw new BadCredentialsException("Usuario o contraseña incorrectos");
        }

        if (usuario.getEstado() != EstadoGeneral.ACTIVO) {
            throw new BadCredentialsException("La cuenta se encuentra inactiva");
        }

        usuario.setUltimaFechaConexion(LocalDateTime.now());
        usuario = usuarioRepository.save(usuario);

        return buildTokenResponse(usuario);
    }

    @Override
    public TokenResponse refresh(Jwt refreshTokenJwt) {
        // El propio Resource Server (JwtDecoder + TokenVersionValidationFilter) ya
        // validó firma, expiración y tokenVersion antes de llegar acá: si algo de
        // eso hubiera fallado, el SecurityContext se habría limpiado y el
        // controlador nunca habría recibido un Jwt no-nulo. Igual se revalida la
        // existencia del usuario por robustez.
        if (refreshTokenJwt == null) {
            throw new BadCredentialsException("Refresh token no encontrado, inválido o expirado");
        }

        UUID usuarioId = UUID.fromString(refreshTokenJwt.getSubject());
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new NotFoundException("Usuario no encontrado"));

        Long tokenVersion = refreshTokenJwt.getClaim("version");
        if (tokenVersion == null || usuario.getTokenVersion() != tokenVersion) {
            throw new BadCredentialsException("Refresh token revocado");
        }

        // Se rota también el refresh token en cada llamada (no solo el access
        // token) para reducir la ventana de uso de un refresh token
        // interceptado; no se incrementa tokenVersion acá (eso solo ocurre en
        // logout/cambio de contraseña), así que varios refresh tokens vigentes
        // pueden coexistir para el mismo usuario (p.ej. varios dispositivos).
        return buildTokenResponse(usuario);
    }

    @Override
    public void logout(UUID usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new NotFoundException("Usuario no encontrado"));
        usuario.setTokenVersion(usuario.getTokenVersion() + 1);
        usuarioRepository.save(usuario);
    }

    @Override
    public void cambiarPassword(UUID usuarioId, String currentPassword, String newPassword) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new NotFoundException("Usuario no encontrado"));

        if (!passwordEncoder.matches(currentPassword, usuario.getPasswordHash())) {
            throw new BadRequestException("La contraseña actual es incorrecta");
        }

        usuario.setPasswordHash(passwordEncoder.encode(newPassword));
        usuario.setTokenVersion(usuario.getTokenVersion() + 1);
        usuarioRepository.save(usuario);
    }

    private TokenResponse buildTokenResponse(Usuario usuario) {
        List<String> roles = extractRoleNames(usuario);

        String accessToken = jwtUtils.generateAccessToken(usuario.getId(), usuario.getUsername(), usuario.getTokenVersion(), roles);
        String refreshToken = jwtUtils.generateRefreshToken(usuario.getId(), usuario.getUsername(), usuario.getTokenVersion(), roles);

        return TokenResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .user(LoginUserResponse.builder()
                        .id(usuario.getId())
                        .username(usuario.getUsername())
                        .primerNombre(usuario.getPrimerNombre())
                        .apellido(usuario.getApellido())
                        .correoElectronico(usuario.getCorreoElectronico())
                        .roles(roles)
                        .estado(usuario.getEstado())
                        .build())
                .build();
    }

    private List<String> extractRoleNames(Usuario usuario) {
        return usuario.getUsuarioRoles().stream()
                .filter(ur -> ur.getEstado() == EstadoGeneral.ACTIVO)
                .map(ur -> ur.getRol().getNombre())
                .collect(Collectors.toList());
    }

    private UsuarioResponse mapToUsuarioResponse(Usuario usuario) {
        return UsuarioResponse.builder()
                .id(usuario.getId())
                .primerNombre(usuario.getPrimerNombre())
                .segundoNombre(usuario.getSegundoNombre())
                .apellido(usuario.getApellido())
                .dni(usuario.getDni())
                .nacionalidad(usuario.getNacionalidad())
                .direccion(usuario.getDireccion())
                .telefono(usuario.getTelefono())
                .correoElectronico(usuario.getCorreoElectronico())
                .username(usuario.getUsername())
                .estado(usuario.getEstado())
                .ultimaFechaConexion(usuario.getUltimaFechaConexion())
                .createdAt(usuario.getCreatedAt())
                .roles(extractRoleNames(usuario))
                .build();
    }
}
