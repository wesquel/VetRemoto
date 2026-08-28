package com.vetremoto.identity.repository;

/** Projecao de uma linha da matriz {@code role_permissions x permissions} pra um papel. */
public interface PermissionMatrixRow {
    String getCode();
    String getDescription();
    Boolean getCanRead();
    Boolean getCanWrite();
    Boolean getCanDelete();
    Boolean getCanExport();
}
