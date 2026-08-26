package com.vetremoto.config;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Converte um {@link Jwt} validado em um {@link JwtAuthenticationToken} com as
 * {@link GrantedAuthority}s derivadas das claims do VetRemoto.
 *
 * <h3>Claims suportadas (MVP e Cognito)</h3>
 * <p>O conversor e projetado para ser compativel com as claims do MVP (JWT proprio)
 * e com AWS Cognito (V2/V3) sem mudanca de codigo:</p>
 *
 * <table border="1">
 *   <tr><th>Claim JWT</th><th>Significado</th><th>Cognito equivalente</th></tr>
 *   <tr><td>{@code roles}</td><td>Lista de papeis do ator</td><td>{@code cognito:groups}</td></tr>
 *   <tr><td>{@code tenant_id}</td><td>UUID do municipio</td><td>{@code custom:tenant_id}</td></tr>
 *   <tr><td>{@code is_global_scope}</td><td>true para equipe global</td><td>{@code custom:is_global_scope}</td></tr>
 * </table>
 *
 * <p>As authorities sao prefixadas com {@code ROLE_} para compatibilidade com
 * {@code @PreAuthorize("hasRole('veterinarian')")} nos Controllers.</p>
 */
public class VetRemotoJwtConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private static final String ROLES_CLAIM = "roles";
    private static final String COGNITO_GROUPS_CLAIM = "cognito:groups";

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Collection<GrantedAuthority> authorities = extractAuthorities(jwt);
        return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
    }

    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        // Tenta claim "roles" (MVP) — fallback para "cognito:groups" (Cognito V2/V3)
        List<String> roles = jwt.getClaimAsStringList(ROLES_CLAIM);
        if (roles == null || roles.isEmpty()) {
            roles = jwt.getClaimAsStringList(COGNITO_GROUPS_CLAIM);
        }
        if (roles == null) {
            return Collections.emptyList();
        }

        return roles.stream()
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .collect(Collectors.toList());
    }
}
