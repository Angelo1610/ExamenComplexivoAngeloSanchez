package ec.edu.espe.usuarios.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Cliente: NO comparte clave primaria con Usuario (a diferencia del patrón
 * @MapsId usado para Usuario/UsuarioRol en master-ms). Tiene su propio id
 * generado y una FK normal hacia usuario, porque no todo Usuario es un
 * Cliente (los administradores no tienen fila en esta tabla).
 */
@Entity
@Table(name = "cliente")
@Getter
@Setter
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", unique = true, nullable = false)
    private Usuario usuario;

    @Column(name = "fecha_registro", nullable = false, updatable = false)
    private LocalDateTime fechaRegistro;

    @PrePersist
    protected void onCreate() {
        fechaRegistro = LocalDateTime.now();
    }
}
