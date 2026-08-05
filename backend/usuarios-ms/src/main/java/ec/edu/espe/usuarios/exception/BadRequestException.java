package ec.edu.espe.usuarios.exception;

/**
 * Solicitud inválida por una razón que no es de validación de campos
 * (ej. contraseña actual incorrecta en login) -> 400 (ver GlobalExceptionHandler).
 */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
