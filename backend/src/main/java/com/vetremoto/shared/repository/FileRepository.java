package com.vetremoto.shared.repository;

import com.vetremoto.shared.domain.FileEntity;
import com.vetremoto.shared.domain.FileOwnerType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FileRepository extends JpaRepository<FileEntity, UUID> {

    List<FileEntity> findByOwnerTypeAndOwnerId(FileOwnerType ownerType, UUID ownerId);
}
