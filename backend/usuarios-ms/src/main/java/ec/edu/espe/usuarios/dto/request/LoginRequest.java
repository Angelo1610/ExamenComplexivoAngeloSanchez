package ec.edu.espe.usuarios.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LoginRequest {

    @NotBlank(message = "El username es obligatorio")
    @Size(max = 50)
    private String username;

    @NotBlank(message = "La contraseña es obligatoria")
    private String password;
}
