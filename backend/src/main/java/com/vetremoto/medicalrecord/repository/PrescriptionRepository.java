package com.vetremoto.medicalrecord.repository;

import com.vetremoto.medicalrecord.domain.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PrescriptionRepository extends JpaRepository<Prescription, UUID> {

    List<Prescription> findByMedicalRecordId(UUID medicalRecordId);
}
