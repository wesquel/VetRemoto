# syntax=docker/dockerfile:1

# ============================================================================
# Build stage — compila com o Maven Wrapper, cacheia dependencias numa camada
# separada (so reinvalida se o pom.xml mudar, nao a cada alteracao de codigo).
# ============================================================================
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /workspace

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# mvnw pode chegar com CRLF / sem bit +x quando o repo e clonado no Windows
# (git core.autocrlf) — sem isto: "./mvnw: not found", exit 127. tr -d '\r'
# e seguro no busybox do alpine.
RUN tr -d '\r' < mvnw > mvnw.unix && mv mvnw.unix mvnw && chmod +x mvnw
RUN ./mvnw -q dependency:go-offline

COPY src/ src/
RUN ./mvnw -q -DskipTests package

# ============================================================================
# Runtime stage — so o JRE + o jar, sem toolchain de build na imagem final.
# ============================================================================
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app

# Roda como usuario nao-root (padrao de seguranca de imagem, nao depende de AWS).
RUN addgroup -S vetremoto && adduser -S vetremoto -G vetremoto
COPY --from=build /workspace/target/*.jar app.jar
RUN chown vetremoto:vetremoto app.jar
USER vetremoto

EXPOSE 8080

# Perfil default = dev; sobrescrito via SPRING_PROFILES_ACTIVE no docker-compose/ECS.
ENV SPRING_PROFILES_ACTIVE=dev
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
