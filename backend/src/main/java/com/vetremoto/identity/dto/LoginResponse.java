package com.vetremoto.identity.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Resposta do login (POST /api/v1/auth/login).
 *
 * <p>Dois cenarios possiveis:</p>
 * <ul>
 *   <li><b>MFA desabilitado ou usuario sem MFA:</b> retorna {@code accessToken} e
 *       {@code refreshToken} diretamente (status 200).</li>
 *   <li><b>MFA habilitado:</b> retorna apenas {@code mfaChallengeId} (status 202),
 *       sem tokens — o cliente deve chamar POST /auth/mfa/verify em seguida.</li>
 * </ul>
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record LoginResponse(

    /** Token de acesso JWT (curta duracao — 15 min). Presente apenas apos MFA completo. */
    String accessToken,

    /** Token de renovacao (7 dias). Rotativo — invalido apos primeiro uso. */
    String refreshToken,

    /** Tipo do token. Sempre "Bearer". */
    String tokenType,

    /** Segundos para expirar o access token. */
    Long expiresIn,

    /**
     * ID do desafio MFA. Presente apenas quando MFA e necessario.
     * O cliente usa este ID em POST /auth/mfa/verify.
     */
    String mfaChallengeId,

    /** Indica se MFA e necessario para concluir o login. */
    Boolean mfaRequired
) {

    public static LoginResponse withTokens(String accessToken, String refreshToken, long expiresIn) {
        return new LoginResponse(accessToken, refreshToken, "Bearer", expiresIn, null, false);
    }

    public static LoginResponse withMfaChallenge(String mfaChallengeId) {
        return new LoginResponse(null, null, null, null, mfaChallengeId, true);
    }
}
