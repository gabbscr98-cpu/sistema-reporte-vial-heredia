package cr.ac.roadsignal;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class ValidationTest {
    @Test void rejectsInvalidPhoto() {
        assertThrows(ResponseStatusException.class, () -> Reports.photoBytes("data:image/jpeg;base64,AAAA"));
        assertThrows(ResponseStatusException.class, () -> Reports.photoBytes(null));
    }
    @Test void passwordValidationCountsBytesForBcrypt() {
        assertFalse(Accounts.validPassword("muy-corta"));
        assertFalse(Accounts.validPassword("é".repeat(37)));
        assertTrue(Accounts.validPassword("una-frase-larga"));
    }
}
