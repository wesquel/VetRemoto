package com.vetremoto.shared.integration;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * MVP local: gera os PDFs sem depender de nenhum servico terceiro (Fase 6 troca por
 * uma Lambda, ver {@link PdfGeneratorService}). {@code generateSimplePdf} monta um PDF
 * minimo a mao (texto cru, sem biblioteca); {@code generatePrescriptionPdf} usa PDFBox
 * (unica dependencia nova) — delega pro layout dedicado em {@link PrescriptionPdfRenderer}.
 */
@Service
@RequiredArgsConstructor
public class SimplePdfGeneratorService implements PdfGeneratorService {

    private static final int PAGE_HEIGHT = 792;
    private static final int MARGIN_TOP = 50;
    private static final int LINE_HEIGHT = 18;

    private final PrescriptionPdfRenderer prescriptionPdfRenderer;

    @Override
    public byte[] generateSimplePdf(String title, List<String> lines) {
        try {
            return build(title, lines);
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gerar PDF", e);
        }
    }

    @Override
    public byte[] generatePrescriptionPdf(PrescriptionPdfData data) {
        return prescriptionPdfRenderer.render(data);
    }

    private byte[] build(String title, List<String> lines) throws IOException {
        List<String> allLines = new ArrayList<>();
        allLines.add(title);
        allLines.add("");
        allLines.addAll(lines);

        String contentStream = buildContentStream(allLines);
        byte[] contentBytes = contentStream.getBytes(StandardCharsets.ISO_8859_1);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();

        write(out, "%PDF-1.4\n");

        offsets.add(out.size());
        write(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        offsets.add(out.size());
        write(out, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

        offsets.add(out.size());
        write(out, "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                + "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");

        offsets.add(out.size());
        write(out, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

        offsets.add(out.size());
        write(out, "5 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
        out.write(contentBytes);
        write(out, "\nendstream\nendobj\n");

        int xrefOffset = out.size();
        write(out, "xref\n0 6\n0000000000 65535 f \n");
        for (int offset : offsets) {
            write(out, "%010d 00000 n \n".formatted(offset));
        }
        write(out, "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF");

        return out.toByteArray();
    }

    private String buildContentStream(List<String> lines) {
        StringBuilder sb = new StringBuilder();
        sb.append("BT /F1 12 Tf ").append(50).append(' ').append(PAGE_HEIGHT - MARGIN_TOP).append(" Td\n");
        for (int i = 0; i < lines.size(); i++) {
            if (i > 0) {
                sb.append("0 ").append(-LINE_HEIGHT).append(" Td\n");
            }
            sb.append('(').append(escape(lines.get(i))).append(") Tj\n");
        }
        sb.append("ET");
        return sb.toString();
    }

    private String escape(String text) {
        return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    private void write(ByteArrayOutputStream out, String s) throws IOException {
        out.write(s.getBytes(StandardCharsets.ISO_8859_1));
    }
}
