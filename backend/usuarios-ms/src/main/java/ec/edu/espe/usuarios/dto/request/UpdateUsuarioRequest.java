package ec.edu.espe.usuarios.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Actualización de perfil (PUT /api/v1/usuarios/{id}). No incluye username,
 * password, roles ni estado: cada uno tiene su propio endpoint dedicado.
 * Todos los campos son opcionales (solo se actualiza lo que venga no-nulo).
 */
@Data
public class UpdateUsuarioRequest {

    @Size(max = 50)
    private String primerNombre;

    @Size(max = 50)
    private String segundoNombre;

    @Size(max = 50)
    private String apellido;

    @Size(max = 50)
    private String nacionalidad;

    @Size(max = 150)
    private String direccion;

    @Pattern(regexp = "[0-9+()\\-\\s]{7,20}", message = "Formato de teléfono inválido")
    private String telefono;
}
