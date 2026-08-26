package com.vetremoto.identity.controller;

import com.vetremoto.identity.dto.*;
import com.vetremoto.identity.service.AuthService;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/**
 * Endpoints de autenticacao do VetRemoto.
 *
 * <p>Conforme spec: {@code vetremoto-api-identidade.yaml}</p>
 *
 * <ul>
 *   <li>POST /api/v1/auth/login        — autenticacao email+senha</li>
 *   <li>POST /api/v1/auth/mfa/verify   — verificacao OTP (MFA)</li>
 *   <li>POST /api/v1/auth/refresh      — renovacao do access token</li>
 *   <li>POST /api/v1/auth/logout       — revogacao do refresh token</li>
 *   <li>GET  /api/v1/auth/me           — perfil do usuario autenticado</li>
 * </ul>
 *
 * <p><b>Seguranca:</b> nenhum dado sensivel (senha, etc.) aparece em logs.
 * O {@link com.vetremoto.shared.exception.GlobalExceptionHandler} garante que
 * nenhum stack trace vaze para o cliente.</p>
 */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Autenticacao e gerenciamento de sessao")
public class AuthController {

    private final AuthService authService;

    /**
     * Autentica o usuario com email e senha.
     *
     * <p>Se MFA estiver habilitado: retorna {@code 202} com {@code mfaChallengeId}.<br>
     * Se MFA desabilitado: retorna {@code 200} com {@code accessToken} + {@code refreshToken}.</p>
     */
    @PostMapping("/login")
    @Operation(summary = "Login com email e senha")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response = authService.login(request);

        // 202 se MFA requerido; 200 se tokens emitidos diretamente
        if (Boolean.TRUE.equals(response.mfaRequired())) {
            return ResponseEntity.accepted().body(ApiResponse.ok(response));
        }
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    /**
     * Verifica o codigo OTP do desafio MFA e emite os tokens.
     */
    @PostMapping("/mfa/verify")
    @Operation(summary = "Verificacao de codigo MFA (OTP)")
    public ResponseEntity<ApiResponse<LoginResponse>> verifyMfa(
            @Valid @RequestBody MfaVerifyRequest request) {

        LoginResponse response = authService.verifyMfa(request);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    /**
     * Renova o access token usando um refresh token valido.
     * O refresh token antigo e invalidado (rotativo).
     */
    @PostMapping("/refresh")
    @Operation(summary = "Renovacao do access token")
    public ResponseEntity<ApiResponse<LoginResponse>> refresh(
            @Valid @RequestBody RefreshTokenRequest request) {

        LoginResponse response = authService.refresh(request);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    /**
     * Encerra a sessao do usuario revogando o refresh token.
     */
    @PostMapping("/logout")
    @Operation(summary = "Logout — revoga o refresh token", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> logout(
            @Valid @RequestBody RefreshTokenRequest request) {

        authService.logout(request.refreshToken());
        return ResponseEntity.ok(ApiResponse.noContent());
    }

    /**
     * Retorna o perfil completo do usuario autenticado (dados do JWT + banco).
     */
    @GetMapping("/me")
    @Operation(summary = "Perfil do usuario autenticado", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<UserProfileDto>> me(
            @AuthenticationPrincipal Jwt jwt) {

        UserProfileDto profile = authService.getProfile(jwt);
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }
}
