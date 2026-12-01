package nocountry.crm.feature.whatsapp;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class TwilioWhatsAppServiceTest {

    @Test
    void startupDoesNotRequireTwilioCredentials() {
        assertDoesNotThrow(() -> new TwilioWhatsAppService().init());
    }

    @Test
    void sendingMessageFailsWhenTwilioIsNotConfigured() {
        TwilioWhatsAppService service = new TwilioWhatsAppService();

        assertThrows(IllegalStateException.class, () -> service.enviarMensaje("+123456789", "test"));
    }
}
