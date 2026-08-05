package ec.edu.espe.usuarios.services;

import ec.edu.espe.usuarios.dto.response.ClienteResponse;

import java.util.List;
import java.util.UUID;

public interface ClienteService {
    List<ClienteResponse> getAllClientes();
    ClienteResponse getClienteById(UUID id);

    /** Usado por @PreAuthorize para el chequeo "ADMIN o dueño del recurso". */
    boolean perteneceAUsuario(UUID clienteId, UUID usuarioId);
}
