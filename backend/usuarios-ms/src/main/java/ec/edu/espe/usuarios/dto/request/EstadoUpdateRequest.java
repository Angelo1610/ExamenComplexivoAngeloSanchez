package ec.edu.espe.usuarios.dto.request;

import ec.edu.espe.usuarios.entity.EstadoGeneral;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class EstadoUpdateRequest {

    @NotNull(message = "El estado es obligatorio")
    private EstadoGeneral estado;
}
