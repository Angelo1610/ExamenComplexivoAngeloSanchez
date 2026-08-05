package ec.edu.espe.usuarios.controller;

import ec.edu.espe.usuarios.dto.request.AsignarRolRequest;
import ec.edu.espe.usuarios.dto.request.EstadoUpdateRequest;
import ec.edu.espe.usuarios.dto.request.UpdateUsuarioRequest;
import ec.edu.espe.usuarios.dto.request.UsuarioRequest;
import ec.edu.espe.usuarios.dto.response.RolResponse;
import ec.edu.espe.usuarios.dto.response.UsuarioResponse;
import ec.edu.espe.usuarios.entity.EstadoGeneral;
import ec.edu.espe.usuarios.services.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<UsuarioResponse>> getUsuarios(
            @RequestParam(required = false) EstadoGeneral estado,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(usuarioService.getUsuarios(estado, page, size));
    }

    @PreAuthorize("hasRole('ADMIN') or #id.toString() == authentication.principal.subject")
    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponse> getUsuarioById(@PathVariable UUID id) {
        return ResponseEntity.ok(usuarioService.getUsuarioById(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<UsuarioResponse> createUsuario(@Valid @RequestBody UsuarioRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.createUsuarioStaff(request));
    }

    @PreAuthorize("hasRole('ADMIN') or #id.toString() == authentication.principal.subject")
    @PutMapping("/{id}")
    public ResponseEntity<UsuarioResponse> updateUsuario(@PathVariable UUID id, @Valid @RequestBody UpdateUsuarioRequest request) {
        return ResponseEntity.ok(usuarioService.updateUsuario(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/estado")
    public ResponseEntity<UsuarioResponse> cambiarEstado(@PathVariable UUID id, @Valid @RequestBody EstadoUpdateRequest request) {
        return ResponseEntity.ok(usuarioService.cambiarEstado(id, request.getEstado()));
    }

    @PreAuthorize("hasRole('ADMIN') or #id.toString() == authentication.principal.subject")
    @GetMapping("/{id}/roles")
    public ResponseEntity<List<RolResponse>> getRolesDeUsuario(@PathVariable UUID id) {
        return ResponseEntity.ok(usuarioService.getRolesDeUsuario(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{id}/roles")
    public ResponseEntity<UsuarioResponse> asignarRol(@PathVariable UUID id, @Valid @RequestBody AsignarRolRequest request) {
        return ResponseEntity.ok(usuarioService.asignarRol(id, request.getRolId()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}/roles/{rolId}")
    public ResponseEntity<Void> quitarRol(@PathVariable UUID id, @PathVariable UUID rolId) {
        usuarioService.quitarRol(id, rolId);
        return ResponseEntity.noContent().build();
    }
}
