package ec.edu.espe.usuarios.exception;

/**
 * Recurso no encontrado -> 404 (ver GlobalExceptionHandler).
 */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
