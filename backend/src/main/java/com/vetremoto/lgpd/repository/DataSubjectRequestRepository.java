package com.vetremoto.lgpd.repository;

import com.vetremoto.lgpd.domain.DataSubjectRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface DataSubjectRequestRepository extends JpaRepository<DataSubjectRequest, UUID> {

    Page<DataSubjectRequest> findByUserId(UUID userId, Pageable pageable);
}
