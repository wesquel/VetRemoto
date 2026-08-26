package com.vetremoto.pets.repository;

import com.vetremoto.pets.domain.Tutor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TutorRepository extends JpaRepository<Tutor, UUID> {

    Optional<Tutor> findByUserId(UUID userId);
}
