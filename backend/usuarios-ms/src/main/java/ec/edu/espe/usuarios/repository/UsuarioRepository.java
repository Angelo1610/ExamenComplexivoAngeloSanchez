package ec.edu.espe.usuarios.repository;

import ec.edu.espe.usuarios.entity.EstadoGeneral;
import ec.edu.espe.usuarios.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    boolean existsByUsername(String username);

    boolean existsByDni(String dni);

    boolean existsByCorreoElectronico(String correoElectronico);

    Optional<Usuario> findByUsername(String username);

    @Query("select distinct u from Usuario u left join fetch u.usuarioRoles ur left join fetch ur.rol where u.id = :id")
    Optional<Usuario> findByIdWithRoles(@Param("id") UUID id);

    List<Usuario> findByEstado(EstadoGeneral estado);
}
