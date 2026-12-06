package cr.ac.roadsignal;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.*;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Notifications {
    private final JdbcClient db;
    private final JavaMailSender sender;
    private final String from;
    private static final Map<String,String> STATES = Map.of("pending","Pendiente","progress","En proceso","done","Resuelto");
    private record Pending(long id, String reportId, String recipient, String status) {}

    Notifications(JdbcClient db, JavaMailSender sender, @Value("${roadsignal.mail-from}") String from) {
        this.db = db;
        this.sender = sender;
        this.from = from;
    }

    @Scheduled(fixedDelay=5000)
    @Transactional
    public void deliver() {
        db.sql("""
            SELECT id,report_id,recipient,status FROM mail_outbox
             WHERE sent_at IS NULL AND ready_at <= CURRENT_TIMESTAMP AND attempts < 8
             ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
            """).query((row,index) -> new Pending(row.getLong("id"),row.getString("report_id"),row.getString("recipient"),row.getString("status"))).optional().ifPresent(row -> {
            var message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(row.recipient());
            message.setSubject("RoadSignal · Actualización de " + row.reportId());
            message.setText("El reporte " + row.reportId() + " ahora está " + STATES.get(row.status()) + ".");
            try {
                sender.send(message);
                db.sql("UPDATE mail_outbox SET sent_at=CURRENT_TIMESTAMP WHERE id=?").param(row.id()).update();
            } catch (MailException ex) {
                db.sql("UPDATE mail_outbox SET attempts=attempts+1,ready_at=CURRENT_TIMESTAMP+interval '1 minute' WHERE id=?")
                        .param(row.id()).update();
            }
        });
    }
}
