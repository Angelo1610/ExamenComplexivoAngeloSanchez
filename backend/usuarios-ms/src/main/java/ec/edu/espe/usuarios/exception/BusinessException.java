package ec.edu.espe.usuarios.exception;

/**
 * Violación de una regla de negocio (ej. contraseña actual incorrecta,
 * rol ya asignado, etc.) -> 409 Conflict (ver GlobalExceptionHandler).
 */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
