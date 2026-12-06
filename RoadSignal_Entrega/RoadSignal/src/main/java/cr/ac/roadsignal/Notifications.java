package cr.ac.roadsignal;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
class Notifications {
    private static final Map<String,String> STATES = Map.of("pending", "Pendiente", "progress", "En proceso", "done", "Resuelto");
    private final JdbcClient db;
    private final JavaMailSender smtp;
    private final RestClient brevo;
    private final boolean hasTransport;
    private final String from;
    private final String portalUrl;

    private record Pending(long id, String reportId, String recipient, String status) {}

    Notifications(JdbcClient db, JavaMailSender smtp, RestClient.Builder client,
                  @Value("${roadsignal.mail-from}") String from,
                  @Value("${BREVO_API_KEY:}") String apiKey,
                  @Value("${RENDER:false}") boolean hosted,
                  @Value("${SMTP_HOST:}") String smtpHost,
                  @Value("${RENDER_EXTERNAL_URL:}") String portalUrl) {
        this.db = db;
        this.smtp = smtp;
        this.from = from.strip();
        this.portalUrl = portalUrl;
        if (!apiKey.isBlank() && Portal.validEmail(this.from) && !this.from.endsWith("@example.test")) {
            var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build());
            factory.setReadTimeout(Duration.ofSeconds(8));
            brevo = client.requestFactory(factory).baseUrl("https://api.brevo.com/v3")
                    .defaultHeader("api-key", apiKey.strip()).build();
        } else {
            brevo = null;
        }
        hasTransport = brevo != null || (!hosted && apiKey.isBlank()) || !smtpHost.isBlank();
    }

    @Scheduled(fixedDelay=5000)
    @Transactional
    public void deliver() {
        if (!hasTransport) return;
        db.sql("""
            SELECT id,report_id,recipient,status FROM mail_outbox
             WHERE sent_at IS NULL AND ready_at <= CURRENT_TIMESTAMP AND attempts < 8
             ORDER BY ready_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
            """).query((row,index) -> new Pending(row.getLong("id"),row.getString("report_id"),row.getString("recipient"),row.getString("status"))).optional().ifPresent(row -> {
            String subject = "RoadSignal · Actualización de " + row.reportId();
            String text = "El reporte " + row.reportId() + " ahora está " + STATES.get(row.status()) + ".";
            if (!portalUrl.isBlank()) text += "\n\nVer ficha: " + portalUrl + "/?reporte=" + row.reportId() + "#visor";
            try {
                if (brevo != null) sendWithBrevo(brevo, from, row.recipient(), subject, text);
                else sendWithSmtp(row.recipient(), subject, text);
                db.sql("UPDATE mail_outbox SET sent_at=CURRENT_TIMESTAMP WHERE id=?").param(row.id()).update();
            } catch (MailException | RestClientException ex) {
                db.sql("UPDATE mail_outbox SET attempts=attempts+1,ready_at=CURRENT_TIMESTAMP+interval '1 minute' WHERE id=?")
                        .param(row.id()).update();
            }
        });
    }

    static void sendWithBrevo(RestClient client, String from, String recipient, String subject, String text) {
        client.post().uri("/smtp/email")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("sender", Map.of("name", "RoadSignal", "email", from),
                        "to", List.of(Map.of("email", recipient)), "subject", subject, "textContent", text))
                .retrieve().toBodilessEntity();
    }

    private void sendWithSmtp(String recipient, String subject, String text) {
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(text);
        smtp.send(message);
    }
}
