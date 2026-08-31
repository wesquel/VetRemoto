package com.vetremoto;

import com.vetremoto.shared.integration.PrescriptionPdfData;
import com.vetremoto.shared.integration.PrescriptionPdfRenderer;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Sem Spring context de propósito — {@link PrescriptionPdfRenderer} não tem
 * dependência nenhuma, só desenha a partir do {@link PrescriptionPdfData} que
 * recebe. Cobre o caminho feliz (poucos itens, cabe numa página) e o de
 * paginação (itens/orientação longos o bastante pra estourar a primeira página).
 */
class PrescriptionPdfRendererTest {

    private final PrescriptionPdfRenderer renderer = new PrescriptionPdfRenderer();

    @Test
    void generatesValidSinglePagePdf() throws IOException {
        PrescriptionPdfData data = sampleData(List.of(
                new PrescriptionPdfData.Item("Meloxicam 2 mg, comprimido de uso veterinário",
                        "1 caixa com 10 comprimidos", "Dar 1 comprimido por via oral, uma vez ao dia, junto com a comida",
                        "durante 4 dias"),
                new PrescriptionPdfData.Item("Ômega 3 veterinário, 500 mg em cápsula",
                        "1 frasco com 60 cápsulas", "Dar 1 cápsula por via oral, uma vez ao dia, no jantar",
                        "uso contínuo até a reavaliação")
        ), "Mantenha o anti-inflamatório apenas pelos 4 dias e suspenda se houver vômito ou falta de apetite.");

        byte[] pdf = renderer.render(data);

        assertThat(pdf).isNotEmpty();
        assertThat(new String(pdf, 0, 5, java.nio.charset.StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        try (PDDocument doc = Loader.loadPDF(pdf)) {
            assertThat(doc.getNumberOfPages()).isEqualTo(1);
        }
    }

    @Test
    void paginatesWhenContentOverflowsFirstPage() throws IOException {
        List<PrescriptionPdfData.Item> manyItems = java.util.stream.IntStream.rangeClosed(1, 12)
                .mapToObj(i -> new PrescriptionPdfData.Item(
                        "Medicamento de teste número " + i + ", comprimido revestido de uso veterinário",
                        "1 caixa com 30 comprimidos",
                        "Dar 1 comprimido por via oral, a cada 12 horas, sempre nos mesmos horários",
                        "uso contínuo por 30 dias, sem interrupção sem orientação veterinária"))
                .toList();

        PrescriptionPdfData data = sampleData(manyItems,
                "Orientação bem longa pra garantir quebra de linha e ocupar bastante espaço vertical na página, "
                        + "testando o comportamento de paginação quando o conteúdo não cabe numa página só.");

        byte[] pdf = renderer.render(data);

        try (PDDocument doc = Loader.loadPDF(pdf)) {
            assertThat(doc.getNumberOfPages()).isGreaterThan(1);
        }
    }

    private PrescriptionPdfData sampleData(List<PrescriptionPdfData.Item> items, String notes) {
        return new PrescriptionPdfData(
                UUID.randomUUID(),
                OffsetDateTime.now(),
                "João Pessoa",
                "Dra. Helena Marques Vieira",
                "CRMV-PB 4211",
                "Nina",
                "Cachorro",
                "Border collie",
                "female",
                "4 anos",
                "18,4 kg",
                "982000411730552",
                "Marina Ribeiro Azevedo",
                "328.554.910-07",
                "(11) 98812-4470",
                "Av. Paulista, 1620, apto 91, Bela Vista, São Paulo, SP",
                items,
                notes);
    }
}
