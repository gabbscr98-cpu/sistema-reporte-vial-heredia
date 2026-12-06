package cr.ac.roadsignal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ReportApi.class)
@Import(Security.class)
class ReportApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean Reports reports;

    @Test void anonymousApiRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/reports")).andExpect(status().isUnauthorized());
    }
    @Test @WithMockUser(roles="CITIZEN")
    void citizenCannotChangeStatus() throws Exception {
        mvc.perform(patch("/api/reports").with(csrf()).contentType("application/json").content("{}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(reports);
    }
    @Test @WithMockUser(roles="CITIZEN")
    void citizenNeedsCsrfToCreate() throws Exception {
        mvc.perform(post("/api/reports").contentType("application/json").content("{}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(reports);
    }
    @Test @WithMockUser(roles="ADMIN")
    void simultaneousChangesHaveAnExplicitConflictResponse() throws Exception {
        when(reports.update(any(),anyString())).thenThrow(new ReportConflict());
        mvc.perform(patch("/api/reports").with(csrf()).contentType("application/json")
                .content("{\"id\":\"RS-AABBCCDDEE\",\"status\":\"done\",\"version\":0,\"note\":\"\"}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("report_conflict"));
    }

    @Test @WithMockUser(roles="CITIZEN")
    void malformedReportHasReadableFeedback() throws Exception {
        mvc.perform(post("/api/reports").with(csrf()).contentType("application/json").content("{"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").exists());
        verifyNoInteractions(reports);
    }
}
