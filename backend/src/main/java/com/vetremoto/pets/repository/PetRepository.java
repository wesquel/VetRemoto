package com.vetremoto.pets.repository;

import com.vetremoto.pets.domain.Pet;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PetRepository extends JpaRepository<Pet, UUID> {

    Page<Pet> findByTutorId(UUID tutorId, Pageable pageable);

    @org.springframework.data.jpa.repository.Query("SELECT p.id FROM Pet p WHERE p.tutorId = :tutorId")
    List<UUID> findIdsByTutorId(UUID tutorId);

    /**
     * Candidatos a duplicata dentro do tenant corrente (RLS ja restringe o escopo —
     * nao ha necessidade de filtrar {@code tenant_id} explicitamente na query).
     */
    List<Pet> findByDeduplicationKey(String deduplicationKey);
}
