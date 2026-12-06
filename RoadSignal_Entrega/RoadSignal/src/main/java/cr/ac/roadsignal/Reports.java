package cr.ac.roadsignal;

import java.time.OffsetDateTime;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class Reports {
    private static final Pattern ID = Pattern.compile("RS-[0-9A-F]{10}");
    private static final String JPEG = "data:image/jpeg;base64,";
    private static final Set<String> STATUSES = Set.of("pending","progress","done");
    private static final Set<String> SEVERITIES = Set.of("low","medium","high");
    private final JdbcClient db;
    private final Accounts accounts;

    record Entry(String status, String actor, String note, String type, OffsetDateTime at) {}
    record Report(String id, String title, String place, String description, double lat, double lng, String severity,
                  String status, OffsetDateTime created, int version, boolean mine, boolean hasPhoto, List<Entry> history) {}
    record Create(String id, String title, String place, String description, Double lat, Double lng, String severity, String photo) {}
    record Change(String id, String status, String note, Integer version) {}
    private record Current(String owner, String status, int version) {}

    Reports(JdbcClient db, Accounts accounts) { this.db = db; this.accounts = accounts; }

    private static ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    private static void validId(String id) {
        if (id == null || !ID.matcher(id).matches()) throw error(HttpStatus.BAD_REQUEST,"El código no es válido.");
    }

    private static boolean length(String value, int min, int max) {
        return value != null && value.strip().length() >= min && value.strip().length() <= max;
    }

    static byte[] photoBytes(String value) {
        if (value == null || !value.startsWith(JPEG) || value.length() > 550_000)
            throw error(HttpStatus.BAD_REQUEST,"Elegí una fotografía JPEG de tamaño válido.");
        try {
            var bytes = Base64.getDecoder().decode(value.substring(JPEG.length()));
            if (bytes.length < 4 || (bytes[0] & 255) != 255 || (bytes[1] & 255) != 216 || (bytes[2] & 255) != 255)
                throw new IllegalArgumentException();
            return bytes;
        } catch (IllegalArgumentException invalid) {
            throw error(HttpStatus.BAD_REQUEST,"La fotografía JPEG no es válida.");
        }
    }

    private static final String SELECT = """
        SELECT r.id,r.title,r.place,r.description,r.lat,r.lng,r.severity,r.status,r.created,r.version,
               r.owner = ? AS mine, EXISTS(SELECT 1 FROM report_photo p WHERE p.report_id=r.id) AS has_photo
          FROM report r
        """;

    private Report mapped(java.sql.ResultSet row, int index) throws java.sql.SQLException {
        return new Report(row.getString("id"),row.getString("title"),row.getString("place"),row.getString("description"),
                row.getDouble("lat"),row.getDouble("lng"),row.getString("severity"),row.getString("status"),
                row.getObject("created",OffsetDateTime.class),row.getInt("version"),row.getBoolean("mine"),
                row.getBoolean("has_photo"),new ArrayList<>());
    }

    private record TrackedEntry(String reportId, Entry entry) {}

    @Transactional(readOnly=true, isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public List<Report> all(String viewer) {
        var records = db.sql(SELECT + " ORDER BY r.created DESC, r.id").param(viewer).query(this::mapped).list();
        if (records.isEmpty()) return records;
        var rows = new LinkedHashMap<String,Report>();
        records.forEach(record -> rows.put(record.id(),record));
        db.sql("SELECT report_id,status,actor,note,type,at FROM movement ORDER BY id")
                .query((row,index) -> new TrackedEntry(row.getString("report_id"),entry(row))).list()
                .forEach(record -> { var report = rows.get(record.reportId()); if (report != null) report.history().add(record.entry()); });
        return records;
    }

    private Entry entry(java.sql.ResultSet row) throws java.sql.SQLException {
        return new Entry(row.getString("status"),row.getString("actor"),row.getString("note"),
                row.getString("type"),row.getObject("at",OffsetDateTime.class));
    }

    private Report one(String id, String viewer) {
        var result = db.sql(SELECT + " WHERE r.id=?").params(viewer,id).query(this::mapped).optional()
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND,"Reporte no encontrado."));
        result.history().addAll(db.sql("SELECT status,actor,note,type,at FROM movement WHERE report_id=? ORDER BY id")
                .param(id).query((row,index) -> entry(row)).list());
        return result;
    }

    String photo(String id) {
        validId(id);
        return db.sql("SELECT jpeg FROM report_photo WHERE report_id=?").param(id).query((row,index) -> row.getBytes(1))
                .optional().map(bytes -> JPEG + Base64.getEncoder().encodeToString(bytes))
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND,"Fotografía no encontrada."));
    }

    @Transactional
    public Report create(Create input, String owner) {
        validId(input.id());
        if (!length(input.title(),5,75) || !length(input.place(),3,90) || !length(input.description(),12,600)
                || input.severity() == null || !SEVERITIES.contains(input.severity())
                || input.lat() == null || input.lng() == null || !Double.isFinite(input.lat()) || !Double.isFinite(input.lng())
                || input.lat() < 9.90 || input.lat() > 10.20 || input.lng() < -84.24 || input.lng() > -84.02) {
            throw error(HttpStatus.BAD_REQUEST,"Revisá los datos y la ubicación del reporte.");
        }
        byte[] photo = photoBytes(input.photo());
        var added = db.sql("""
                INSERT INTO report(id,owner,title,place,description,lat,lng,severity,status)
                VALUES (?,?,?,?,?,?,?,?,'pending') ON CONFLICT DO NOTHING
                """).params(input.id(),owner,input.title().strip(),input.place().strip(),input.description().strip(),
                    input.lat(),input.lng(),input.severity()).update();
        if (added == 0) {
            Report existing = one(input.id(),owner);
            if (!existing.mine()) throw error(HttpStatus.CONFLICT,"El código ya existe.");
            return existing;
        }
        db.sql("INSERT INTO report_photo(report_id,jpeg) VALUES (?,?)").params(input.id(),photo).update();
        db.sql("INSERT INTO movement(report_id,status,actor,type) VALUES (?,'pending',?,'status')")
                .params(input.id(),accounts.name(owner)).update();
        return one(input.id(),owner);
    }

    @Transactional
    public Report update(Change change, String editor) {
        validId(change.id());
        if (change.status() == null || !STATUSES.contains(change.status()) || change.version() == null
                || change.note() == null || change.note().length() > 300)
            throw error(HttpStatus.BAD_REQUEST,"La actualización no es válida.");
        var current = db.sql("SELECT owner,status,version FROM report WHERE id=? FOR UPDATE").param(change.id())
                .query((row,index) -> new Current(row.getString("owner"),row.getString("status"),row.getInt("version")))
                .optional().orElseThrow(() -> error(HttpStatus.NOT_FOUND,"Reporte no encontrado."));
        if (change.version() != current.version()) throw new ReportConflict();
        boolean changed = !change.status().equals(current.status());
        if (!changed && change.note().isBlank()) throw error(HttpStatus.BAD_REQUEST,"Elegí otro estado o agregá una nota.");
        db.sql("UPDATE report SET status=?,version=version+1 WHERE id=?").params(change.status(),change.id()).update();
        db.sql("INSERT INTO movement(report_id,status,actor,note,type) VALUES (?,?,?,?,?)")
                .params(change.id(),change.status(),accounts.name(editor),change.note().strip(),changed ? "status" : "note").update();
        if (changed) db.sql("INSERT INTO mail_outbox(report_id,recipient,status) VALUES (?,?,?)")
                .params(change.id(),current.owner(),change.status()).update();
        return one(change.id(),editor);
    }
}
class ReportConflict extends RuntimeException {}

