package cr.ac.roadsignal;

import java.util.Map;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reports")
class ReportApi {
    private final Reports reports;
    ReportApi(Reports reports) { this.reports = reports; }

    @GetMapping
    Map<String,Object> get(Authentication user, @RequestParam(required=false) String id) {
        return id == null ? Map.of("reports",reports.all(user.getName())) : Map.of("photo",reports.photo(id));
    }

    @PostMapping
    ResponseEntity<Map<String,Object>> create(@RequestBody Reports.Create input, Authentication user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("report",reports.create(input,user.getName())));
    }

    @PatchMapping
    Map<String,Object> update(@RequestBody Reports.Change input, Authentication user) {
        return Map.of("report",reports.update(input,user.getName()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String,String>> error(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("error",ex.getReason()));
    }

    @ExceptionHandler(ReportConflict.class)
    ResponseEntity<Map<String,String>> conflict() {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "error","El reporte cambió. Volvé a abrir la ficha.", "code","report_conflict"));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String,String>> invalidRequest() {
        return ResponseEntity.badRequest().body(Map.of("error","El contenido del reporte no se pudo leer."));
    }
}

