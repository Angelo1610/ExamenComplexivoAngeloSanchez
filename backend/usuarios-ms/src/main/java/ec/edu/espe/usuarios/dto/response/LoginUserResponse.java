package ec.edu.espe.usuarios.dto.response;

import ec.edu.espe.usuarios.entity.EstadoGeneral;
import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.UUID;

/**
 * Representación resumida del usuario incluida dentro de TokenResponse
 * (login/refresh). No expone datos sensibles ni todos los campos de perfil.
 */
@Data
@Builder
public class LoginUserResponse {
    private UUID id;
    private String username;
    private String primerNombre;
    private String apellido;
    private String correoElectronico;
    private List<String> roles;
    private EstadoGeneral estado;
}
