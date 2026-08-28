package com.vetremoto.teleconsultation.repository;

import com.vetremoto.teleconsultation.domain.ConsultationMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ConsultationMessageRepository extends JpaRepository<ConsultationMessage, UUID> {

    List<ConsultationMessage> findByConsultationIdOrderByCreatedAtAsc(UUID consultationId);
}
