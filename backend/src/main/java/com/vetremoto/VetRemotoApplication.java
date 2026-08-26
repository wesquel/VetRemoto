package com.vetremoto;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * VetRemoto — Plataforma SaaS multi-tenant de telemedicina veterinária municipal.
 *
 * <p>Arquitetura: monólito modular por bounded context (DDD leve), preparado para
 * extração futura de serviços independentes (Telemedicina e Notificações são
 * os primeiros candidatos — ver roadmap-backend.md, seção Escalabilidade).</p>
 *
 * <p>Bounded contexts:
 * <ul>
 *   <li>{@code identity}       – Autenticação, usuários, roles/permissions</li>
 *   <li>{@code pets}           – Pets, tutores, comorbidades</li>
 *   <li>{@code appointment}    – Triagem, agendamento, fila de atendimento</li>
 *   <li>{@code teleconsultation} – Sessão de vídeo/chat (Chime SDK futuramente)</li>
 *   <li>{@code medicalrecord}  – Prontuário, prescrição, arquivos</li>
 *   <li>{@code billing}        – Planos, contratos, vidas ativas, faturas</li>
 *   <li>{@code notification}   – Notificações multicanal (app, SMS, e-mail, WhatsApp V2)</li>
 *   <li>{@code lgpd}           – Consentimentos, exercício de direitos do titular</li>
 *   <li>{@code audit}          – Log imutável de auditoria (append-only)</li>
 * </ul>
 * </p>
 *
 * <p><b>Auth:</b> MVP usa JWT emitido pela própria aplicação via Spring Security.
 * V2/V3 migra para AWS Cognito — apenas o {@code issuer-uri} muda no YAML,
 * o Resource Server permanece idêntico.</p>
 *
 * <p><b>Multi-tenancy:</b> {@code tenant_id} em todas as tabelas + Row Level Security
 * no PostgreSQL. O contexto de tenant é injetado via {@code TenantFilter} a partir
 * do JWT e nunca aceito do payload do cliente.</p>
 */
@SpringBootApplication
@EnableAsync
@EnableScheduling
public class VetRemotoApplication {

    public static void main(String[] args) {
        SpringApplication.run(VetRemotoApplication.class, args);
    }
}
