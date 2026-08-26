package com.vetremoto.config;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.util.UUID;

/**
 * Configuracao de JWT para o MVP do VetRemoto.
 *
 * <h3>Estrategia de chave RSA assimetrica</h3>
 * <p>Usamos RSA (par publico/privado) em vez de HMAC (chave simetrica) por dois motivos:</p>
 * <ol>
 *   <li><b>Seguranca:</b> a chave privada nunca precisa ser compartilhada com
 *       servicos que apenas validam tokens — eles recebem apenas a chave publica
 *       (ou a URL do JWKS endpoint).</li>
 *   <li><b>Compatibilidade com Cognito (V2/V3):</b> AWS Cognito tambem usa RSA.
 *       Quando migrarmos, o {@link JwtDecoder} simplesmente aponta para o JWKS
 *       do Cognito ({@code issuer-uri} no YAML) — zero mudanca de codigo.</li>
 * </ol>
 *
 * <h3>Geracao de chave em dev</h3>
 * <p>No perfil {@code dev}, um par RSA-2048 e gerado automaticamente em memoria
 * a cada startup da aplicacao. Isso elimina a necessidade de arquivos .pem
 * commitados no repositorio (evitando o risco de chaves de desenvolvimento
 * vazarem para producao).</p>
 *
 * <p>Em producao, as chaves serao carregadas do AWS Secrets Manager via
 * variaveis de ambiente (implementado na Fase 6).</p>
 */
@Slf4j
@Configuration
public class JwtConfig {

    /**
     * Par de chaves RSA-2048 gerado em memoria no startup.
     * Em producao (Fase 6), substituir por chaves carregadas do Secrets Manager.
     */
    @Bean
    public KeyPair jwtRsaKeyPair() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair keyPair = generator.generateKeyPair();
            log.info("Par de chaves RSA-2048 gerado em memoria para JWT (dev). " +
                     "Em producao, use chaves persistentes via Secrets Manager.");
            return keyPair;
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao gerar par de chaves RSA para JWT", e);
        }
    }

    /**
     * Encoder JWT: assina tokens com a chave privada RSA.
     * Usado pelo {@link com.vetremoto.identity.service.JwtTokenProvider}.
     */
    @Bean
    public JwtEncoder jwtEncoder(KeyPair jwtRsaKeyPair) {
        RSAKey rsaKey = new RSAKey.Builder((RSAPublicKey) jwtRsaKeyPair.getPublic())
                .privateKey((RSAPrivateKey) jwtRsaKeyPair.getPrivate())
                .keyID(UUID.randomUUID().toString())
                .build();

        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(rsaKey)));
    }

    /**
     * Decoder JWT: valida tokens com a chave publica RSA.
     *
     * <p><b>Migracao para Cognito (V2/V3):</b> quando o {@code issuer-uri} no YAML
     * apontar para o Cognito, este bean deixa de ser necessario — o Spring Boot
     * auto-configura o decoder via JWKS do Cognito. Bastara remover este bean
     * e ajustar o YAML.</p>
     */
    @Bean
    public JwtDecoder jwtDecoder(KeyPair jwtRsaKeyPair) {
        return NimbusJwtDecoder
                .withPublicKey((RSAPublicKey) jwtRsaKeyPair.getPublic())
                .build();
    }

    /**
     * Encoder de senha BCrypt.
     * Strength 12 para producao (ajustavel via properties se necessario).
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }
}
