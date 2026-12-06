CREATE TABLE account (
  email varchar(254) PRIMARY KEY,
  name varchar(60) NOT NULL,
  password_hash varchar(100) NOT NULL,
  role varchar(12) NOT NULL CHECK (role IN ('CITIZEN','ADMIN'))
);

CREATE TABLE report (
  id varchar(20) PRIMARY KEY,
  owner varchar(254) NOT NULL REFERENCES account(email),
  title varchar(75) NOT NULL,
  place varchar(90) NOT NULL,
  description varchar(600) NOT NULL,
  lat double precision NOT NULL CHECK (lat BETWEEN 9.90 AND 10.20),
  lng double precision NOT NULL CHECK (lng BETWEEN -84.24 AND -84.02),
  severity varchar(8) NOT NULL CHECK (severity IN ('low','medium','high')),
  status varchar(10) NOT NULL CHECK (status IN ('pending','progress','done')),
  created timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0
);
CREATE INDEX report_owner_created ON report(owner, created DESC);
CREATE INDEX report_status_created ON report(status, created DESC);

CREATE TABLE report_photo (
  report_id varchar(20) PRIMARY KEY REFERENCES report(id),
  jpeg bytea NOT NULL CHECK (octet_length(jpeg) <= 412500)
);

CREATE TABLE movement (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  report_id varchar(20) NOT NULL REFERENCES report(id),
  status varchar(10) NOT NULL CHECK (status IN ('pending','progress','done')),
  actor varchar(60) NOT NULL,
  note varchar(300) NOT NULL DEFAULT '',
  type varchar(6) NOT NULL CHECK (type IN ('status','note')),
  at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX movement_report_id ON movement(report_id, id);

CREATE TABLE mail_outbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  report_id varchar(20) NOT NULL REFERENCES report(id),
  recipient varchar(254) NOT NULL REFERENCES account(email),
  status varchar(10) NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  ready_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at timestamptz
);
CREATE INDEX mail_outbox_pending ON mail_outbox (ready_at, id) WHERE sent_at IS NULL;

