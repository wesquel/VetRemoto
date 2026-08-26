package com.vetremoto.pets.dto;

import java.util.List;

public record PetDuplicateSuspectedResponse(String message, List<PetResponse> candidates) {
}
