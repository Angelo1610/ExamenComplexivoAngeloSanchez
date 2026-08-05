package ec.edu.espe.usuarios.controller;

import ec.edu.espe.usuarios.dto.request.EstadoUpdateRequest;
import ec.edu.espe.usuarios.dto.request.RolRequest;
import ec.edu.espe.usuarios.dto.response.RolResponse;
import ec.edu.espe.usuarios.services.RolService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class RolController {

    private final RolService rolService;

    @GetMapping
    public ResponseEntity<List<RolResponse>> getAllRoles() {
        return ResponseEntity.ok(rolService.getAllRoles());
    }

    @PostMapping
    public ResponseEntity<RolResponse> createRol(@Valid @RequestBody RolRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(rolService.createRol(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RolResponse> updateRol(@PathVariable UUID id, @Valid @RequestBody RolRequest request) {
        return ResponseEntity.ok(rolService.updateRol(id, request));
    }

    @PatchMapping("/{id}/estado")
    public ResponseEntity<RolResponse> cambiarEstado(@PathVariable UUID id, @Valid @RequestBody EstadoUpdateRequest request) {
        return ResponseEntity.ok(rolService.cambiarEstado(id, request.getEstado()));
    }
}
