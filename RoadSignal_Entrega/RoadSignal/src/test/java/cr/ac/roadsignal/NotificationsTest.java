package cr.ac.roadsignal;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

class NotificationsTest {
    @Test
    void sendsOnlyTheReportUpdateToTheReporter() {
        var builder = RestClient.builder().baseUrl("https://api.brevo.com/v3").defaultHeader("api-key", "local-test");
        var mock = MockRestServiceServer.bindTo(builder).build();
        var json = new ObjectMapper();
        mock.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("api-key", "local-test"))
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(request -> assertEquals(json.readTree("""
                    {"sender":{"name":"RoadSignal","email":"project@example.com"},
                     "to":[{"email":"citizen@example.com"}],
                     "subject":"RoadSignal · Actualización de RS-1234567890",
                     "textContent":"El reporte ahora está Resuelto."}
                    """), json.readTree(((MockClientHttpRequest) request).getBodyAsString())))
                .andRespond(withStatus(HttpStatus.CREATED));
        Notifications.sendWithBrevo(builder.build(), "project@example.com", "citizen@example.com",
                "RoadSignal · Actualización de RS-1234567890", "El reporte ahora está Resuelto.");
        mock.verify();
    }
}
