package com.vetremoto.shared.integration;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Todos os dados já resolvidos (sem entidades JPA, sem lazy-loading) que
 * {@link PdfGeneratorService#generatePrescriptionPdf} precisa pra desenhar o
 * documento — montado por {@code PrescriptionService} a partir de
 * {@code Prescription}/{@code MedicalRecord}/{@code Pet}/{@code Tutor}/
 * {@code Veterinarian}/{@code User}. Mantido fora do pacote {@code medicalrecord}
 * de propósito: o port {@link PdfGeneratorService} não deve depender de um
 * módulo de domínio específico.
 */
public record PrescriptionPdfData(
        UUID prescriptionId,
        OffsetDateTime issuedAt,
        String municipioNome,

        String vetNome,
        String vetCrmv,

        String petNome,
        String petEspecie,
        String petRaca,
        String petSexo,
        String petIdadeAproximada,
        String petPeso,
        String petMicrochip,

        String tutorNome,
        String tutorCpf,
        String tutorTelefone,
        String tutorEndereco,

        List<Item> itens,
        String orientacoes
) {

    public record Item(String medicamento, String dosagem, String frequencia, String duracao) {
    }
}
