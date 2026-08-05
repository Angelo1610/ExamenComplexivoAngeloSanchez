package ec.edu.espe.usuarios.services;

import ec.edu.espe.usuarios.dto.request.UpdateUsuarioRequest;
import ec.edu.espe.usuarios.dto.request.UsuarioRequest;
import ec.edu.espe.usuarios.dto.response.RolResponse;
import ec.edu.espe.usuarios.dto.response.UsuarioResponse;
import ec.edu.espe.usuarios.entity.EstadoGeneral;

import java.util.List;
import java.util.UUID;

public interface UsuarioService {
    List<UsuarioResponse> getUsuarios(EstadoGeneral estado, Integer page, Integer size);
    UsuarioResponse getUsuarioById(UUID id);
    UsuarioResponse createUsuarioStaff(UsuarioRequest request);
    UsuarioResponse updateUsuario(UUID id, UpdateUsuarioRequest request);
    UsuarioResponse cambiarEstado(UUID id, EstadoGeneral estado);
    List<RolResponse> getRolesDeUsuario(UUID id);
    UsuarioResponse asignarRol(UUID id, UUID rolId);
    void quitarRol(UUID id, UUID rolId);
}
