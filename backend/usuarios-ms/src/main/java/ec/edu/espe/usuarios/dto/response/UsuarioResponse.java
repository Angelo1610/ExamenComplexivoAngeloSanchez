package ec.edu.espe.usuarios.dto.response;

import ec.edu.espe.usuarios.entity.EstadoGeneral;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class UsuarioResponse {
    private UUID id;
    private String primerNombre;
    private String segundoNombre;
    private String apellido;
    private String dni;
    private String nacionalidad;
    private String direccion;
    private String telefono;
    private String correoElectronico;
    private String username;
    private EstadoGeneral estado;
    private LocalDateTime ultimaFechaConexion;
    private LocalDateTime createdAt;
    private List<String> roles;
}
