package com.vetremoto.appointment.repository;

import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface VeterinarianRepository extends JpaRepository<Veterinarian, UUID> {

    Optional<Veterinarian> findByUserId(UUID userId);

    /** "Veterinarios disponiveis" mostrado na tela de fila do cidadao — RLS ja restringe ao tenant. */
    long countByAvailabilityStatus(AvailabilityStatus availabilityStatus);

    /**
     * {@code Veterinarian.userId} e uma FK crua (sem associacao JPA) — "fullName" so
     * existe em {@code User}. O JOIN explicito aqui existe so pra permitir ordenar
     * por {@code u.fullName}; ver {@code VeterinarianAdminService#listForTenant}, que
     * traduz o "fullName" recebido do cliente pra esse alias antes de chegar aqui.
     */
    @Query("SELECT v FROM Veterinarian v JOIN User u ON u.id = v.userId")
    Page<Veterinarian> findAllWithUserJoin(Pageable pageable);
}
