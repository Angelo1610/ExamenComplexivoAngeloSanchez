package ec.edu.espe.usuarios.controller;

import ec.edu.espe.usuarios.dto.response.ClienteResponse;
import ec.edu.espe.usuarios.services.ClienteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/clientes")
@RequiredArgsConstructor
public class ClienteController {

    private final ClienteService clienteService;

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<ClienteResponse>> getAllClientes() {
        return ResponseEntity.ok(clienteService.getAllClientes());
    }

    // "self" acá significa que la fila cliente pertenece al usuario autenticado
    // (clienteId != usuarioId), por eso el chequeo se delega al bean de
    // servicio en vez de comparar directamente contra authentication.principal.
    @PreAuthorize("hasRole('ADMIN') or @clienteService.perteneceAUsuario(#id, T(java.util.UUID).fromString(authentication.principal.subject))")
    @GetMapping("/{id}")
    public ResponseEntity<ClienteResponse> getClienteById(@PathVariable UUID id) {
        return ResponseEntity.ok(clienteService.getClienteById(id));
    }
}
