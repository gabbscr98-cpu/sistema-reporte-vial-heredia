CREATE INDEX report_created_id ON report(created DESC, id);
CREATE INDEX mail_outbox_ready ON mail_outbox(ready_at, id)
  WHERE sent_at IS NULL AND attempts < 8;
DROP INDEX mail_outbox_pending;
