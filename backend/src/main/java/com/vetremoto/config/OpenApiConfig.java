package com.vetremoto.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.Components;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuracao do Swagger UI / OpenAPI para o VetRemoto.
 *
 * <p>Adiciona suporte a autenticacao Bearer JWT no Swagger UI,
 * permitindo testar endpoints protegidos diretamente na interface.</p>
 *
 * <p>Desabilitado em producao via {@code application-prod.yml}:
 * {@code springdoc.swagger-ui.enabled=false}</p>
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI vetRemotoOpenAPI() {
        final String securitySchemeName = "bearerAuth";

        return new OpenAPI()
                .info(new Info()
                        .title("VetRemoto API")
                        .version("v1")
                        .description("API REST da plataforma de telemedicina veterinaria municipal VetRemoto. " +
                                     "Autentique-se via POST /api/v1/auth/login e cole o accessToken no botao Authorize."))
                .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
                .components(new Components()
                        .addSecuritySchemes(securitySchemeName,
                                new SecurityScheme()
                                        .name(securitySchemeName)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")));
    }
}
