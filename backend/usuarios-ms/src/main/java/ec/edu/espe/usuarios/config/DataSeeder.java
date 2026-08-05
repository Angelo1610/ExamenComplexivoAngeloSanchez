package ec.edu.espe.usuarios.config;

import ec.edu.espe.usuarios.entity.Cliente;
import ec.edu.espe.usuarios.entity.EstadoGeneral;
import ec.edu.espe.usuarios.entity.Rol;
import ec.edu.espe.usuarios.entity.Usuario;
import ec.edu.espe.usuarios.entity.UsuarioRol;
import ec.edu.espe.usuarios.entity.UsuarioRolId;
import ec.edu.espe.usuarios.repository.ClienteRepository;
import ec.edu.espe.usuarios.repository.RolRepository;
import ec.edu.espe.usuarios.repository.UsuarioRepository;
import ec.edu.espe.usuarios.repository.UsuarioRolRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Datos de arranque, idempotentes por registro: cada rol/usuario se crea solo
 * si todavía no existe (por nombre de rol / username), en vez de un único
 * flag global "si ya hay algo, no toques nada" — así, si más adelante se
 * agrega un nuevo usuario demo acá, arrancar la app sobre una base de datos
 * que ya tenía datos previos igual lo crea, sin duplicar ni tocar el resto.
 *
 * Credenciales de DEMO (documentadas acá a propósito, no usar en producción):
 *   admin           -> carlos.andrade  / Admin123*
 *   clientes        -> maria.torres    / Cliente123*
 *                      juan.perez      / Cliente123*
 *   mixto (admin+cliente, para demostrar ambos roles con una sola cuenta)
 *                   -> usuario.mixto   / Mixto123*
 * Los hashes BCrypt se generan en tiempo de ejecución con el PasswordEncoder
 * inyectado (nunca se hardcodean hashes).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final RolRepository rolRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioRolRepository usuarioRolRepository;
    private final ClienteRepository clienteRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Verificando datos de prueba de usuarios-ms...");

        // Nombres de rol en minúscula ('admin', 'cliente'): los servicios NestJS
        // (peliculas-ms, reservas-ms) normalizan los roles del claim JWT con
        // roles.map(r => r.toLowerCase()) antes de compararlos, así que el
        // valor canónico guardado acá y el que viaja en el token deben quedar
        // ya en minúsculas para evitar descalces de mayúsculas/minúsculas.
        Rol admin = obtenerOCrearRol("admin", "Administrador con acceso completo al sistema");
        Rol cliente = obtenerOCrearRol("cliente", "Cliente que puede reservar boletos de películas");

        crearUsuarioSiNoExiste(
                "carlos.andrade", "Admin123*",
                () -> crearUsuario("Carlos", "Andrés", "Andrade", "1710034567", "Ecuatoriana",
                        "Av. Amazonas N34-56, Quito", "0991234567", "admin@cines.ec",
                        "carlos.andrade", "Admin123*"),
                usuario -> asignarRol(usuario, admin));

        crearUsuarioSiNoExiste(
                "maria.torres", "Cliente123*",
                () -> crearUsuario("María", "Fernanda", "Torres", "1723456789", "Ecuatoriana",
                        "Calle Larga 12-45, Cuenca", "0987654321", "maria.torres@correo.com",
                        "maria.torres", "Cliente123*"),
                usuario -> { asignarRol(usuario, cliente); crearCliente(usuario); });

        crearUsuarioSiNoExiste(
                "juan.perez", "Cliente123*",
                () -> crearUsuario("Juan", "Sebastián", "Pérez", "0912345678", "Ecuatoriana",
                        "Av. 9 de Octubre 100, Guayaquil", "0976543210", "juan.perez@correo.com",
                        "juan.perez", "Cliente123*"),
                usuario -> { asignarRol(usuario, cliente); crearCliente(usuario); });

        // Usuario "mixto": tiene AMBOS roles (admin + cliente) a la vez, para
        // poder demostrar la pantalla de selección de rol y todas las
        // funcionalidades del sistema (de cliente y de administrador) con una
        // sola cuenta, sin tener que cerrar sesión y volver a entrar con otra.
        crearUsuarioSiNoExiste(
                "usuario.mixto", "Mixto123*",
                () -> crearUsuario("Andrea", "Valentina", "Reyes", "1798765432", "Ecuatoriana",
                        "Av. Amazonas y Naciones Unidas, Quito", "0998887766", "usuario.mixto@cines.ec",
                        "usuario.mixto", "Mixto123*"),
                usuario -> { asignarRol(usuario, admin); asignarRol(usuario, cliente); crearCliente(usuario); });

        log.info("Verificación de datos de prueba de usuarios-ms completada.");
    }

    /**
     * Crea el usuario (con sus roles/cliente vía {@code configurar}) solo si
     * no existe todavía un usuario con ese username. El guardado en dos pasos
     * (sin roles primero, luego con roles) se mantiene para que Hibernate le
     * asigne el UUID antes de construir el UsuarioRolId compuesto.
     */
    private void crearUsuarioSiNoExiste(String username, String rawPassword,
                                         java.util.function.Supplier<Usuario> fabricar,
                                         java.util.function.Consumer<Usuario> configurar) {
        if (usuarioRepository.findByUsername(username).isPresent()) {
            log.info("Usuario '{}' ya existe, se omite.", username);
            return;
        }
        Usuario usuario = usuarioRepository.save(fabricar.get());
        configurar.accept(usuario);
        usuarioRepository.save(usuario);
        log.info("Usuario '{}' creado (password de demo: {})", username, rawPassword);
    }

    private Rol obtenerOCrearRol(String nombre, String descripcion) {
        return rolRepository.findByNombre(nombre).orElseGet(() -> rolRepository.save(Rol.builder()
                .nombre(nombre)
                .descripcion(descripcion)
                .estado(EstadoGeneral.ACTIVO)
                .build()));
    }

    private Usuario crearUsuario(String primerNombre, String segundoNombre, String apellido, String dni,
                                  String nacionalidad, String direccion, String telefono, String correo,
                                  String username, String rawPassword) {
        return Usuario.builder()
                .primerNombre(primerNombre)
                .segundoNombre(segundoNombre)
                .apellido(apellido)
                .dni(dni)
                .nacionalidad(nacionalidad)
                .direccion(direccion)
                .telefono(telefono)
                .correoElectronico(correo)
                .username(username)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .estado(EstadoGeneral.ACTIVO)
                .tokenVersion(0L)
                .build();
    }

    private void asignarRol(Usuario usuario, Rol rol) {
        usuario.getUsuarioRoles().add(UsuarioRol.builder()
                .id(new UsuarioRolId(usuario.getId(), rol.getId()))
                .usuario(usuario)
                .rol(rol)
                .estado(EstadoGeneral.ACTIVO)
                .build());
    }

    private void crearCliente(Usuario usuario) {
        clienteRepository.save(Cliente.builder()
                .usuario(usuario)
                .build());
    }
}
