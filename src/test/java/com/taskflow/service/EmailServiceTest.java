
package com.taskflow.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

@SpringBootTest
class EmailServiceTest {

    @Autowired
    private EmailService emailService;

    @Test
    void sendTestEmail() {

        assertDoesNotThrow(() ->
                emailService.sendEmail(
                        "YOUR_RECEIVING_EMAIL@gmail.com",
                        "TaskFlow Email Test",
                        "Congratulations! Your TaskFlow email service is working successfully."
                )
        );
    }
}
