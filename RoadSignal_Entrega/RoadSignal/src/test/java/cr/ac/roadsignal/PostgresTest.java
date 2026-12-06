package cr.ac.roadsignal;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@EnabledIfEnvironmentVariable(named="ROAD_PG_TESTS", matches="true")
@Transactional
class PostgresTest {
    @Autowired Reports reports;
    @Autowired Accounts accounts;
    @Autowired JdbcClient db;

    @Test void registersPhotographAndEnqueuesOnlyActualStatusChanges() {
        String tag=UUID.randomUUID().toString().replace("-","").substring(0,10).toUpperCase();
        String citizen=Accounts.email(tag+"@example.test");
        String editor=Accounts.email("admin-"+tag+"@example.test");
        assertEquals(1,accounts.register(citizen,"Ciudadanía de prueba","una-clave-larga-21"));
        assertEquals(1,accounts.register(editor,"Municipalidad de prueba","otra-clave-larga-21"));
        String id="RS-"+tag;
        // JPEG header plus a minimal trailer for the service's storage contract.
        String photo="data:image/jpeg;base64,/9j/2Q==";
        var request=new Reports.Create(id,"Hueco junto al parque","Parque Nicolás Ulloa","Deterioro junto al paso peatonal.",9.998,-84.116,"high",photo);
        var created=reports.create(request,citizen);
        assertEquals("pending",created.status());
        assertTrue(created.mine());
        assertEquals(photo,reports.photo(id));
        assertEquals(0,reports.create(request,citizen).version());
        assertEquals(1,reports.update(new Reports.Change(id,"progress","Verificado",0),editor).version());
        assertThrows(ReportConflict.class,() -> reports.update(new Reports.Change(id,"done","",0),editor));
        // The conflict marks the outer transaction for rollback; PostgreSQL is untouched by that exception.
        reports.update(new Reports.Change(id,"progress","Nota municipal",1),editor);
        assertEquals(1,db.sql("SELECT count(*) FROM mail_outbox WHERE report_id=?").param(id).query(Integer.class).single());
        assertFalse(reports.all(editor).stream().filter(item -> item.id().equals(id)).findFirst().orElseThrow().mine());
    }
}
