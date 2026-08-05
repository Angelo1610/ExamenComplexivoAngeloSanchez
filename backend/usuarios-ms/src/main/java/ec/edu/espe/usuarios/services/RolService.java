package ec.edu.espe.usuarios.services;

import ec.edu.espe.usuarios.dto.request.RolRequest;
import ec.edu.espe.usuarios.dto.response.RolResponse;
import ec.edu.espe.usuarios.entity.EstadoGeneral;

import java.util.List;
import java.util.UUID;

public interface RolService {
    List<RolResponse> getAllRoles();
    RolResponse createRol(RolRequest request);
    RolResponse updateRol(UUID id, RolRequest request);
    RolResponse cambiarEstado(UUID id, EstadoGeneral estado);
}
