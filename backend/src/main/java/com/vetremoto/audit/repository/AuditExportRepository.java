package com.vetremoto.audit.repository;

import com.vetremoto.audit.domain.AuditExport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AuditExportRepository extends JpaRepository<AuditExport, UUID> {
}
