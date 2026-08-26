package com.vetremoto.shared.integration;

import java.util.List;

/**
 * Porta de geracao de PDF. MVP local: {@link SimplePdfGeneratorService} monta um PDF
 * minimo, sem depender de bibliotecas externas. Fase 6: trocar por uma Lambda real
 * (ver roadmap 4C) — nenhum Service de dominio muda.
 */
public interface PdfGeneratorService {

    /** Gera um PDF de uma pagina com titulo e linhas de texto simples. */
    byte[] generateSimplePdf(String title, List<String> lines);
}
