package nocountry.crm.feature.auth.security;

import io.jsonwebtoken.security.WeakKeyException;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {

    @Test
    void acceptsBase64KeyWithAtLeast256Bits() {
        JwtService service = new JwtService();
        String key = Base64.getEncoder().encodeToString(new byte[32]);
        ReflectionTestUtils.setField(service, "secretKey", key);

        assertDoesNotThrow(service::init);
    }

    @Test
    void accepts32CharacterRawSecret() {
        JwtService service = new JwtService();
        ReflectionTestUtils.setField(service, "secretKey", "0123456789abcdef0123456789abcdef");

        assertDoesNotThrow(service::init);
    }

    @Test
    void rejectsSecretShorterThan256Bits() {
        JwtService service = new JwtService();
        ReflectionTestUtils.setField(service, "secretKey", "short");

        assertThrows(WeakKeyException.class, service::init);
    }
}
