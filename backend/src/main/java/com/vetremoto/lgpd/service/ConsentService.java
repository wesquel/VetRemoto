package com.vetremoto.lgpd.service;

import com.vetremoto.lgpd.domain.Consent;
import com.vetremoto.lgpd.dto.CreateConsentRequest;
import com.vetremoto.lgpd.repository.ConsentRepository;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.shared.tenant.TenantContext;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConsentService {

    private final ConsentRepository consentRepository;

    /** {@code ip_address} sempre derivado da requisicao — nunca aceito no payload do cliente. */
    @Transactional
    public Consent create(CreateConsentRequest request, HttpServletRequest httpRequest) {
        Consent consent = new Consent();
        consent.setTenantId(TenantContext.getRequired());
        consent.setUserId(SecurityUtils.getCurrentUserId());
        consent.setConsentType(request.consentType());
        consent.setVersion(request.version());
        consent.setAcceptedAt(OffsetDateTime.now());
        consent.setIpAddress(httpRequest.getRemoteAddr());
        return consentRepository.save(consent);
    }

    @Transactional(readOnly = true)
    public List<Consent> listMine() {
        return consentRepository.findByUserId(SecurityUtils.getCurrentUserId());
    }
}
