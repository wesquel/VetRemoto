package com.vetremoto.medicalrecord.repository;

import com.vetremoto.medicalrecord.domain.MedicalRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, UUID> {

    Optional<MedicalRecord> findByConsultationId(UUID consultationId);

    Page<MedicalRecord> findByPetIdOrderByCreatedAtDesc(UUID petId, Pageable pageable);
}
