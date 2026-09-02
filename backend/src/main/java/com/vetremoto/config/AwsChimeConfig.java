package com.vetremoto.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.services.chimesdkmeetings.ChimeSdkMeetingsClient;

/**
 * Cliente do Amazon Chime SDK Meetings — so no perfil {@code prod}
 * (ver {@link com.vetremoto.shared.integration.ChimeVideoSessionService}).
 *
 * <p>Regiao e credenciais vem da cadeia padrao do SDK — no Fargate, o env
 * {@code AWS_REGION} (setado na task definition, ver {@code infra/ecs.tf}) e as
 * credenciais da task role. HTTP sincrono via {@link UrlConnectionHttpClient}
 * (leve — evita puxar o netty do cliente async default).</p>
 */
@Configuration
@Profile("prod")
public class AwsChimeConfig {

    @Bean
    ChimeSdkMeetingsClient chimeSdkMeetingsClient() {
        return ChimeSdkMeetingsClient.builder()
                .httpClient(UrlConnectionHttpClient.create())
                .build();
    }
}
