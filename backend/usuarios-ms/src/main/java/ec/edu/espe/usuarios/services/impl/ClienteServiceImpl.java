package ec.edu.espe.usuarios.services.impl;

import ec.edu.espe.usuarios.dto.response.ClienteResponse;
import ec.edu.espe.usuarios.entity.Cliente;
import ec.edu.espe.usuarios.exception.NotFoundException;
import ec.edu.espe.usuarios.repository.ClienteRepository;
import ec.edu.espe.usuarios.services.ClienteService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

// Nombre de bean explícito para poder referenciarlo cómodamente desde
// expresiones @PreAuthorize (@clienteService.perteneceAUsuario(...)).
@Service("clienteService")
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClienteServiceImpl implements ClienteService {

    private final ClienteRepository clienteRepository;

    @Override
    public List<ClienteResponse> getAllClientes() {
        return clienteRepository.findAll().stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Override
    public ClienteResponse getClienteById(UUID id) {
        return mapToResponse(findOrThrow(id));
    }

    @Override
    public boolean perteneceAUsuario(UUID clienteId, UUID usuarioId) {
        if (clienteId == null || usuarioId == null) {
            return false;
        }
        return clienteRepository.findById(clienteId)
                .map(cliente -> cliente.getUsuario().getId().equals(usuarioId))
                .orElse(false);
    }

    private Cliente findOrThrow(UUID id) {
        return clienteRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Cliente no encontrado: " + id));
    }

    private ClienteResponse mapToResponse(Cliente cliente) {
        return ClienteResponse.builder()
                .id(cliente.getId())
                .usuarioId(cliente.getUsuario().getId())
                .fechaRegistro(cliente.getFechaRegistro())
                .username(cliente.getUsuario().getUsername())
                .primerNombre(cliente.getUsuario().getPrimerNombre())
                .apellido(cliente.getUsuario().getApellido())
                .dni(cliente.getUsuario().getDni())
                .correoElectronico(cliente.getUsuario().getCorreoElectronico())
                .estado(cliente.getUsuario().getEstado())
                .build();
    }
}
