package ec.edu.espe.usuarios.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class AsignarRolRequest {

    @NotNull(message = "El rolId es obligatorio")
    private UUID rolId;
}
