package ec.edu.espe.usuarios.services;

public interface EmailService {
    void enviarCredencialesAcceso(String toEmail, String username, String tempPassword);
}
