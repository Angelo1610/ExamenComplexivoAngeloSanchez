package ec.edu.espe.usuarios.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;
import java.util.UUID;

/**
 * Creación de una cuenta de staff/administrador directamente por un ADMIN
 * (POST /api/v1/usuarios). A diferencia del auto-registro público, aquí el
 * admin decide explícitamente qué roles se asignan.
 */
@Data
public class UsuarioRequest {

    @NotBlank(message = "El primer nombre es obligatorio")
    @Size(max = 50)
    private String primerNombre;

    @Size(max = 50)
    private String segundoNombre;

    @NotBlank(message = "El apellido es obligatorio")
    @Size(max = 50)
    private String apellido;

    @NotBlank(message = "El DNI es obligatorio")
    @Pattern(regexp = "\\d{6,20}", message = "El DNI debe contener solo dígitos (6 a 20)")
    private String dni;

    @NotBlank(message = "La nacionalidad es obligatoria")
    @Size(max = 50)
    private String nacionalidad;

    @NotBlank(message = "La dirección es obligatoria")
    @Size(max = 150)
    private String direccion;

    @NotBlank(message = "El teléfono es obligatorio")
    @Pattern(regexp = "[0-9+()\\-\\s]{7,20}", message = "Formato de teléfono inválido")
    private String telefono;

    @NotBlank(message = "El correo electrónico es obligatorio")
    @Email(message = "El correo electrónico no tiene un formato válido")
    @Size(max = 100)
    private String correoElectronico;

    @NotEmpty(message = "Debe especificar al menos un rol")
    private List<UUID> rolIds;
}
