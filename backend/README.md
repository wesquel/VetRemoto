# VetRemoto — Backend

Plataforma SaaS multi-tenant de telemedicina veterinaria municipal.
**Piloto:** Prefeitura de Joao Pessoa/PB.

## Stack

| Camada     | Tecnologia                |
|------------|---------------------------|
| Linguagem  | Java 25                   |
| Framework  | Spring Boot 4.1.1         |
| Build      | Maven                     |
| Banco      | PostgreSQL (RDS)          |
| Cache      | Redis (ElastiCache)       |
| Auth MVP   | JWT + Spring Security     |
| Auth Futuro| AWS Cognito               |
| Migrations | Flyway                    |

## Estrutura de Pacotes

```
com.vetremoto/
├── identity/          # Autenticacao, usuarios, roles/permissions
├── pets/              # Pets, tutores, comorbidades
├── appointment/       # Triagem, agendamento, fila de atendimento
├── teleconsultation/  # Sessao de video/chat (Chime SDK)
├── medicalrecord/     # Prontuario, prescricao, arquivos
├── billing/           # Planos, contratos, vidas ativas, faturas
├── notification/      # Notificacoes (app, SMS, e-mail, WhatsApp V2)
├── lgpd/              # Consentimentos, exercicio de direitos LGPD
├── audit/             # Log imutavel de auditoria (append-only)
└── shared/            # DTOs comuns, excecoes, utilitarios
```

## Rodando Localmente

### Pre-requisitos
- Java 25
- Docker (para PostgreSQL + Redis locais)
- Maven (ou use o `mvnw` incluso)

### Subindo as dependencias (Docker)
```bash
docker run -d --name vetremoto-pg -e POSTGRES_DB=vetremoto_dev -e POSTGRES_USER=vetremoto -e POSTGRES_PASSWORD=vetremoto -p 5432:5432 postgres:16
docker run -d --name vetremoto-redis -p 6379:6379 redis:7
```

### Rodando a aplicacao
```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

### Rodando testes
```bash
./mvnw test -Dspring.profiles.active=test
```

## Perfis de Properties

| Perfil  | Arquivo                   | Uso                                      |
|---------|---------------------------|------------------------------------------|
| (base)  | `application.yml`         | Configuracoes comuns a todos os perfis   |
| `dev`   | `application-dev.yml`     | Banco local, Swagger ativo, logs verbose |
| `test`  | `application-test.yml`    | Testcontainers, PostgreSQL real          |
| `prod`  | `application-prod.yml`    | ECS Fargate, Secrets Manager, sem Swagger|

## Auth — Estrategia em Duas Etapas

- **MVP:** JWT emitido e validado pela propria aplicacao (Spring Security, chave RSA assimetrica)
- **V2/V3:** Migrar para AWS Cognito — apenas trocar `issuer-uri` no `application-prod.yml`. O Resource Server nao muda.
