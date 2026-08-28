package com.vetremoto.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

/**
 * {@code @EnableAsync} ja esta ligado em {@code VetRemotoApplication}, mas sem um
 * {@code Executor} nomeado "taskExecutor" (nome padrao que o Spring procura pra
 * {@code @Async} sem qualifier explicito), qualquer metodo {@code @Async} cairia
 * no {@code SimpleAsyncTaskExecutor} — uma thread nova por chamada, sem limite.
 */
@Configuration
public class AsyncConfig {

    @Bean(name = "taskExecutor")
    public Executor taskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(8);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("vetremoto-async-");
        executor.initialize();
        return executor;
    }
}
