package com.vetremoto.lgpd.controller;

import com.vetremoto.lgpd.dto.ConsentResponse;
import com.vetremoto.lgpd.dto.CreateConsentRequest;
import com.vetremoto.lgpd.service.ConsentService;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Consentimentos LGPD — roadmap 4E. */
@RestController
@RequestMapping("/api/v1/consents")
@RequiredArgsConstructor
@Tag(name = "Consents", description = "Registro de consentimento LGPD")
public class ConsentController {

    private final ConsentService consentService;

    @PostMapping
    @Operation(summary = "Registrar aceite de consentimento")
    public ResponseEntity<ApiResponse<ConsentResponse>> create(
            @Valid @RequestBody CreateConsentRequest request, HttpServletRequest httpRequest) {
        var consent = consentService.create(request, httpRequest);
        return ResponseEntity.status(201).body(ApiResponse.created(ConsentResponse.from(consent)));
    }

    @GetMapping
    @Operation(summary = "Listar meus consentimentos")
    public ResponseEntity<ApiResponse<List<ConsentResponse>>> list() {
        var consents = consentService.listMine().stream().map(ConsentResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(consents));
    }
}
