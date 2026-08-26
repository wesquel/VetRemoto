package com.vetremoto.appointment.repository;

import com.vetremoto.appointment.domain.Veterinarian;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface VeterinarianRepository extends JpaRepository<Veterinarian, UUID> {

    Optional<Veterinarian> findByUserId(UUID userId);
}
