package ec.edu.espe.usuarios.services;

import ec.edu.espe.usuarios.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.regex.Pattern;

/**
 * Genera username y contraseña temporal para cuentas nuevas (auto-registro
 * público o alta de staff por un admin). Ni el username ni la contraseña
 * inicial los elige el usuario: se generan aquí y se envían por correo.
 */
@Service
@RequiredArgsConstructor
public class CredentialGeneratorService {

    private final UsuarioRepository usuarioRepository;

    private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^a-z0-9]");
    private static final String UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String LOWER = "abcdefghijkmnpqrstuvwxyz";
    private static final String DIGITS = "23456789";
    private static final String SYMBOLS = "!@#$%*?-_";
    private static final String ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS;
    private static final int PASSWORD_LENGTH = 12;
    private static final SecureRandom RANDOM = new SecureRandom();

    /**
     * "Ana Torres" -> "ana.torres" (y "ana.torres2", "ana.torres3"... si ya existe).
     */
    public String generarUsername(String primerNombre, String apellido) {
        String base = normalizar(primerNombre) + "." + normalizar(apellido);
        if (base.equals(".") || base.isBlank()) {
            base = "usuario";
        }
        String username = base;
        int sufijo = 2;
        while (usuarioRepository.existsByUsername(username)) {
            username = base + sufijo;
            sufijo++;
        }
        return username;
    }

    private String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        String sinAcentos = Normalizer.normalize(texto.trim().toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return NON_ALPHANUMERIC.matcher(sinAcentos).replaceAll("");
    }

    /**
     * Contraseña temporal de 12 caracteres con mezcla garantizada de
     * mayúscula, minúscula, dígito y símbolo.
     */
    public String generarPasswordTemporal() {
        char[] password = new char[PASSWORD_LENGTH];
        password[0] = UPPER.charAt(RANDOM.nextInt(UPPER.length()));
        password[1] = LOWER.charAt(RANDOM.nextInt(LOWER.length()));
        password[2] = DIGITS.charAt(RANDOM.nextInt(DIGITS.length()));
        password[3] = SYMBOLS.charAt(RANDOM.nextInt(SYMBOLS.length()));
        for (int i = 4; i < PASSWORD_LENGTH; i++) {
            password[i] = ALL_CHARS.charAt(RANDOM.nextInt(ALL_CHARS.length()));
        }
        // Mezclar para que las posiciones fijas de arriba no sean predecibles.
        for (int i = password.length - 1; i > 0; i--) {
            int j = RANDOM.nextInt(i + 1);
            char tmp = password[i];
            password[i] = password[j];
            password[j] = tmp;
        }
        return new String(password);
    }
}
