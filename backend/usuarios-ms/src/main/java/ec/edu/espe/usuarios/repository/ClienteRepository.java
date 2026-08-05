package ec.edu.espe.usuarios.repository;

import ec.edu.espe.usuarios.entity.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ClienteRepository extends JpaRepository<Cliente, UUID> {
    Optional<Cliente> findByUsuarioId(UUID usuarioId);
}
