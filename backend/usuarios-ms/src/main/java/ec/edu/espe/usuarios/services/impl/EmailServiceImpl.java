package ec.edu.espe.usuarios.services.impl;

import ec.edu.espe.usuarios.services.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String from;

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Override
    public void enviarCredencialesAcceso(String toEmail, String username, String tempPassword) {
        // MAIL_ENABLED=false -> no se intenta ningún envío SMTP; se registran
        // las credenciales por consola para que el flujo funcione sin
        // dependencias externas en desarrollo/offline.
        if (!mailEnabled) {
            log.info("[MAIL DESHABILITADO] Credenciales generadas para {} -> usuario: {} / password temporal: {}",
                    toEmail, username, tempPassword);
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(toEmail);
        message.setSubject("Sistema de Reservas de Películas - Tus credenciales de acceso");
        message.setText(
                "Hola,\n\n" +
                        "Tu cuenta en el Sistema de Reservas de Películas fue creada exitosamente. " +
                        "Estas son tus credenciales de primer acceso:\n\n" +
                        "Usuario: " + username + "\n" +
                        "Contraseña temporal: " + tempPassword + "\n\n" +
                        "Por seguridad, cambia tu contraseña apenas ingreses al sistema " +
                        "(PATCH /api/auth/cambiar-password).\n\n" +
                        "Sistema de Reservas de Películas"
        );

        try {
            mailSender.send(message);
            log.info("Correo de credenciales enviado a {}", toEmail);
        } catch (Exception e) {
            // Envío best-effort: la cuenta ya quedó creada y es la fuente de verdad;
            // un fallo transitorio de SMTP nunca debe bloquear el registro.
            log.error("No se pudo enviar el correo de credenciales a {}: {}", toEmail, e.getMessage());
        }
    }
}
