package ec.edu.espe.usuarios.services.impl;

import ec.edu.espe.usuarios.dto.request.RolRequest;
import ec.edu.espe.usuarios.dto.response.RolResponse;
import ec.edu.espe.usuarios.entity.EstadoGeneral;
import ec.edu.espe.usuarios.entity.Rol;
import ec.edu.espe.usuarios.exception.BusinessException;
import ec.edu.espe.usuarios.exception.NotFoundException;
import ec.edu.espe.usuarios.repository.RolRepository;
import ec.edu.espe.usuarios.services.RolService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class RolServiceImpl implements RolService {

    private final RolRepository rolRepository;

    @Override
    @Transactional(readOnly = true)
    public List<RolResponse> getAllRoles() {
        return rolRepository.findAll().stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Override
    public RolResponse createRol(RolRequest request) {
        if (rolRepository.existsByNombre(request.getNombre())) {
            throw new BusinessException("Ya existe un rol con ese nombre");
        }
        Rol rol = Rol.builder()
                .nombre(request.getNombre())
                .descripcion(request.getDescripcion())
                .estado(EstadoGeneral.ACTIVO)
                .build();
        return mapToResponse(rolRepository.save(rol));
    }

    @Override
    public RolResponse updateRol(UUID id, RolRequest request) {
        Rol rol = findOrThrow(id);
        if (request.getNombre() != null) rol.setNombre(request.getNombre());
        if (request.getDescripcion() != null) rol.setDescripcion(request.getDescripcion());
        return mapToResponse(rolRepository.save(rol));
    }

    @Override
    public RolResponse cambiarEstado(UUID id, EstadoGeneral estado) {
        Rol rol = findOrThrow(id);
        rol.setEstado(estado);
        return mapToResponse(rolRepository.save(rol));
    }

    private Rol findOrThrow(UUID id) {
        return rolRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Rol no encontrado: " + id));
    }

    private RolResponse mapToResponse(Rol rol) {
        return RolResponse.builder()
                .id(rol.getId())
                .nombre(rol.getNombre())
                .descripcion(rol.getDescripcion())
                .estado(rol.getEstado())
                .build();
    }
}
