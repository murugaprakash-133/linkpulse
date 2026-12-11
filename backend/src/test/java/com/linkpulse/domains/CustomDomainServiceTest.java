package com.linkpulse.domains;

import com.linkpulse.dto.DomainRequest;
import com.linkpulse.dto.DomainResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class CustomDomainServiceTest {

    @Mock
    private CustomDomainRepository customDomainRepository;

    @Test
    void testAddAndVerifyDomain_Success() {
        UUID userId = UUID.randomUUID();
        CustomDomainService service = new CustomDomainService(customDomainRepository) {
            @Override
            protected boolean hasMatchingTxtRecord(String host, String expectedToken) {
                return true;
            }
        };

        when(customDomainRepository.existsByDomainName("go.example.com")).thenReturn(false);
        when(customDomainRepository.save(any(CustomDomain.class))).thenAnswer(inv -> {
            CustomDomain d = inv.getArgument(0);
            if (d.getId() == null) d.setId(UUID.randomUUID());
            return d;
        });

        DomainResponse added = service.addDomain(new DomainRequest("https://go.example.com/"), userId);
        assertEquals("go.example.com", added.domainName());
        assertEquals("Pending DNS", added.verificationStatus());
        assertNotNull(added.verificationToken());
        assertTrue(added.verificationToken().startsWith("linkpulse-verify="));

        CustomDomain stored = CustomDomain.builder()
                .id(added.id())
                .userId(userId)
                .domainName("go.example.com")
                .verificationStatus("Pending DNS")
                .verificationToken(added.verificationToken())
                .build();
        when(customDomainRepository.findById(added.id())).thenReturn(Optional.of(stored));

        DomainResponse verified = service.verifyDomain(added.id(), userId);
        assertEquals("Active", verified.verificationStatus());
        assertNotNull(verified.verifiedAt());
    }
}
