package ec.edu.espe.usuarios.dto.response;

import ec.edu.espe.usuarios.entity.EstadoGeneral;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class RolResponse {
    private UUID id;
    private String nombre;
    private String descripcion;
    private EstadoGeneral estado;
}
