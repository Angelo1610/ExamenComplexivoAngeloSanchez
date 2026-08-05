package ec.edu.espe.usuarios.repository;

import ec.edu.espe.usuarios.entity.UsuarioRol;
import ec.edu.espe.usuarios.entity.UsuarioRolId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UsuarioRolRepository extends JpaRepository<UsuarioRol, UsuarioRolId> {
    List<UsuarioRol> findByUsuarioId(UUID usuarioId);
}
