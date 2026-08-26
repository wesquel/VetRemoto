package com.vetremoto.pets.service;

import com.vetremoto.pets.domain.Pet;

import java.util.List;

/**
 * Lancada quando um novo pet colide com a {@code deduplication_key} de um pet
 * ja existente no tenant. Carrega os candidatos para o Controller montar o
 * corpo especial {@code PetDuplicateSuspectedResponse} (409).
 */
public class PetDuplicateSuspectedException extends RuntimeException {

    private final List<Pet> candidates;

    public PetDuplicateSuspectedException(List<Pet> candidates) {
        super("Pet duplicado suspeito: ja existe um cadastro semelhante para este tutor.");
        this.candidates = candidates;
    }

    public List<Pet> getCandidates() {
        return candidates;
    }
}
