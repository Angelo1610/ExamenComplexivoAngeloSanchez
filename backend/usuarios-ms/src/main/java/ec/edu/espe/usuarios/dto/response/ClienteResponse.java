package ec.edu.espe.usuarios.dto.response;

import ec.edu.espe.usuarios.entity.EstadoGeneral;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Cliente "aplanado" con los campos de despliegue de su Usuario asociado,
 * para que el consumidor no tenga que hacer una segunda llamada.
 */
@Data
@Builder
public class ClienteResponse {
    private UUID id;
    private UUID usuarioId;
    private LocalDateTime fechaRegistro;

    private String username;
    private String primerNombre;
    private String apellido;
    private String dni;
    private String correoElectronico;
    private EstadoGeneral estado;
}
