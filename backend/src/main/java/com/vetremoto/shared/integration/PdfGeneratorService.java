package com.vetremoto.shared.integration;

import java.util.List;

/**
 * Porta de geracao de PDF. MVP local: {@link SimplePdfGeneratorService} monta os PDFs
 * localmente (PDFBox), sem depender de nenhum servico terceiro. Fase 6: trocar por uma
 * Lambda real (ver roadmap 4C) — nenhum Service de dominio muda.
 */
public interface PdfGeneratorService {

    /** Gera um PDF de uma pagina com titulo e linhas de texto simples. */
    byte[] generateSimplePdf(String title, List<String> lines);

    /** Gera o documento de prescricao com marca da plataforma, marca d'agua e layout dedicado. */
    byte[] generatePrescriptionPdf(PrescriptionPdfData data);
}
