package ec.edu.espe.usuarios.services.impl;

import ec.edu.espe.usuarios.dto.request.UpdateUsuarioRequest;
import ec.edu.espe.usuarios.dto.request.UsuarioRequest;
import ec.edu.espe.usuarios.dto.response.RolResponse;
import ec.edu.espe.usuarios.dto.response.UsuarioResponse;
import ec.edu.espe.usuarios.entity.EstadoGeneral;
import ec.edu.espe.usuarios.entity.Rol;
import ec.edu.espe.usuarios.entity.Usuario;
import ec.edu.espe.usuarios.entity.UsuarioRol;
import ec.edu.espe.usuarios.entity.UsuarioRolId;
import ec.edu.espe.usuarios.exception.BusinessException;
import ec.edu.espe.usuarios.exception.NotFoundException;
import ec.edu.espe.usuarios.repository.RolRepository;
import ec.edu.espe.usuarios.repository.UsuarioRepository;
import ec.edu.espe.usuarios.services.CredentialGeneratorService;
import ec.edu.espe.usuarios.services.EmailService;
import ec.edu.espe.usuarios.services.UsuarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class UsuarioServiceImpl implements UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final CredentialGeneratorService credentialGeneratorService;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioResponse> getUsuarios(EstadoGeneral estado, Integer page, Integer size) {
        List<Usuario> usuarios = estado != null
                ? usuarioRepository.findByEstado(estado)
                : usuarioRepository.findAll();

        if (page != null && size != null && size > 0) {
            int from = Math.max(page, 0) * size;
            if (from >= usuarios.size()) {
                return List.of();
            }
            int to = Math.min(from + size, usuarios.size());
            usuarios = usuarios.subList(from, to);
        }

        return usuarios.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioResponse getUsuarioById(UUID id) {
        return mapToResponse(findUsuarioOrThrow(id));
    }

    @Override
    public UsuarioResponse createUsuarioStaff(UsuarioRequest request) {
        if (usuarioRepository.existsByDni(request.getDni())) {
            throw new BusinessException("El DNI ya está registrado");
        }
        if (usuarioRepository.existsByCorreoElectronico(request.getCorreoElectronico())) {
            throw new BusinessException("El correo electrónico ya está registrado");
        }

        List<Rol> roles = request.getRolIds().stream()
                .map(rolId -> rolRepository.findById(rolId)
                        .orElseThrow(() -> new NotFoundException("Rol no encontrado: " + rolId)))
                .toList();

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

        // Se guarda primero SIN roles para que Hibernate le asigne el UUID real
        // antes de construir los UsuarioRolId embebidos (usuarioId, rolId).
        usuario = usuarioRepository.save(usuario);

        for (Rol rol : roles) {
            usuario.getUsuarioRoles().add(nuevaAsignacion(usuario, rol));
        }

        usuario = usuarioRepository.save(usuario);

        emailService.enviarCredencialesAcceso(usuario.getCorreoElectronico(), username, tempPassword);

        return mapToResponse(usuario);
    }

    @Override
    public UsuarioResponse updateUsuario(UUID id, UpdateUsuarioRequest request) {
        Usuario usuario = findUsuarioOrThrow(id);

        if (request.getPrimerNombre() != null) usuario.setPrimerNombre(request.getPrimerNombre());
        if (request.getSegundoNombre() != null) usuario.setSegundoNombre(request.getSegundoNombre());
        if (request.getApellido() != null) usuario.setApellido(request.getApellido());
        if (request.getNacionalidad() != null) usuario.setNacionalidad(request.getNacionalidad());
        if (request.getDireccion() != null) usuario.setDireccion(request.getDireccion());
        if (request.getTelefono() != null) usuario.setTelefono(request.getTelefono());

        return mapToResponse(usuarioRepository.save(usuario));
    }

    @Override
    public UsuarioResponse cambiarEstado(UUID id, EstadoGeneral estado) {
        Usuario usuario = findUsuarioOrThrow(id);
        usuario.setEstado(estado);
        return mapToResponse(usuarioRepository.save(usuario));
    }

    @Override
    @Transactional(readOnly = true)
    public List<RolResponse> getRolesDeUsuario(UUID id) {
        Usuario usuario = findUsuarioOrThrow(id);
        return usuario.getUsuarioRoles().stream()
                .map(ur -> RolResponse.builder()
                        .id(ur.getRol().getId())
                        .nombre(ur.getRol().getNombre())
                        .descripcion(ur.getRol().getDescripcion())
                        .estado(ur.getEstado())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    public UsuarioResponse asignarRol(UUID id, UUID rolId) {
        Usuario usuario = findUsuarioOrThrow(id);
        Rol rol = rolRepository.findById(rolId)
                .orElseThrow(() -> new NotFoundException("Rol no encontrado: " + rolId));

        boolean yaAsignado = usuario.getUsuarioRoles().stream()
                .anyMatch(ur -> ur.getRol().getId().equals(rolId));
        if (yaAsignado) {
            throw new BusinessException("El rol ya está asignado a este usuario");
        }

        usuario.getUsuarioRoles().add(nuevaAsignacion(usuario, rol));
        return mapToResponse(usuarioRepository.save(usuario));
    }

    @Override
    public void quitarRol(UUID id, UUID rolId) {
        Usuario usuario = findUsuarioOrThrow(id);
        boolean removed = usuario.getUsuarioRoles().removeIf(ur -> ur.getRol().getId().equals(rolId));
        if (!removed) {
            throw new NotFoundException("El usuario no tiene asignado ese rol");
        }
        usuarioRepository.save(usuario);
    }

    private UsuarioRol nuevaAsignacion(Usuario usuario, Rol rol) {
        return UsuarioRol.builder()
                .id(new UsuarioRolId(usuario.getId(), rol.getId()))
                .usuario(usuario)
                .rol(rol)
                .estado(EstadoGeneral.ACTIVO)
                .build();
    }

    private Usuario findUsuarioOrThrow(UUID id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Usuario no encontrado: " + id));
    }

    private UsuarioResponse mapToResponse(Usuario usuario) {
        List<String> roles = usuario.getUsuarioRoles().stream()
                .filter(ur -> ur.getEstado() == EstadoGeneral.ACTIVO)
                .map(ur -> ur.getRol().getNombre())
                .collect(Collectors.toList());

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
                .roles(roles)
                .build();
    }
}
