package com.vetremoto.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

/**
 * Cliente S3 — so no perfil {@code prod}
 * (ver {@link com.vetremoto.shared.integration.S3FileStorageService};
 * nos demais perfis o storage e o {@code LocalFileStorageService} em disco).
 *
 * <p>Regiao e credenciais vem da cadeia padrao do SDK — no Fargate, o env
 * {@code AWS_REGION} (task definition, ver {@code infra/ecs.tf}) e as
 * credenciais da task role. HTTP sincrono via {@link UrlConnectionHttpClient}
 * (leve — evita puxar o netty do cliente async default). O {@link S3Presigner}
 * so assina URLs localmente, nao faz chamada HTTP, entao nao precisa de
 * cliente HTTP.</p>
 */
@Configuration
@Profile("prod")
public class AwsS3Config {

    @Bean
    S3Client s3Client() {
        return S3Client.builder()
                .httpClient(UrlConnectionHttpClient.create())
                .build();
    }

    @Bean
    S3Presigner s3Presigner() {
        return S3Presigner.create();
    }
}
