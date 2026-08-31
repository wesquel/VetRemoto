package com.vetremoto.shared.integration;

import org.apache.pdfbox.io.IOUtils;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.pdmodel.graphics.state.PDExtendedGraphicsState;
import org.apache.pdfbox.util.Matrix;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Desenha o PDF de prescrição — logo/marca, marca d'água, bloco de animal/tutor,
 * itens numerados, "orientações ao tutor" e rodapé de assinatura — a partir de
 * {@link PrescriptionPdfData} já resolvido (sem entidades JPA). Layout traduzido
 * manualmente (PDFBox não tem flex/grid) do mockup em
 * {@code Arquivos - Contexto/Documento de prescrição médica/Receituario VetRemoto.dc.html}.
 *
 * <p>Duas omissões deliberadas em relação ao mockup, por não termos como preencher
 * com informação real: (1) sem CNPJ/endereço/telefone no cabeçalho — a VetRemoto é a
 * plataforma, não uma clínica com endereço físico registrado; inventar um seria falso.
 * (2) sem QR code de validação — precisaria de um domínio público real e um endpoint
 * de verificação, nenhum dos dois existe ainda (mesma pendência do Route53 no débito
 * técnico de infra). O rodapé também não afirma assinatura por certificado ICP-Brasil
 * — o documento não é assinado criptograficamente, afirmar isso seria falso.</p>
 */
@Component
public class PrescriptionPdfRenderer {

    private static final float PAGE_WIDTH = PDRectangle.A4.getWidth();
    private static final float PAGE_HEIGHT = PDRectangle.A4.getHeight();
    private static final float MARGIN_LEFT = 45f;
    private static final float MARGIN_RIGHT = 45f;
    private static final float MARGIN_TOP = 46f;
    private static final float MARGIN_BOTTOM = 38f;
    private static final float CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;

    private static final Color TEAL_700 = new Color(0x0c, 0x4a, 0x45);
    private static final Color TEAL_600 = new Color(0x0f, 0x5c, 0x55);
    private static final Color TEAL_500 = new Color(0x16, 0x73, 0x6a);
    private static final Color TEAL_100 = new Color(0xc6, 0xe2, 0xde);
    private static final Color TEAL_50 = new Color(0xe6, 0xf2, 0xf0);
    private static final Color TEXT_STRONG = new Color(0x13, 0x1e, 0x1d);
    private static final Color TEXT_BODY = new Color(0x36, 0x43, 0x42);
    private static final Color TEXT_MUTED = new Color(0x6a, 0x78, 0x77);
    private static final Color TEXT_FAINT = new Color(0x8b, 0x99, 0x97);
    private static final Color BORDER_SUBTLE = new Color(0xe5, 0xeb, 0xea);
    private static final Color BORDER_DEFAULT = new Color(0xd2, 0xdb, 0xd9);
    private static final Color BORDER_STRONG = new Color(0xb4, 0xc0, 0xbe);
    private static final Color SURFACE_SUNKEN = new Color(0xf1, 0xf5, 0xf4);
    private static final Color WHITE = Color.WHITE;

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("d 'de' MMMM 'de' yyyy", new Locale("pt", "BR"));

    public byte[] render(PrescriptionPdfData data) {
        try (PDDocument document = new PDDocument()) {
            PDFont regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDFont bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDFont mono = new PDType1Font(Standard14Fonts.FontName.COURIER);
            PDImageXObject logo = loadLogo(document);

            RenderContext ctx = new RenderContext(document, regular, bold, mono, logo, data);
            ctx.newPage(true);

            drawInfoBlock(ctx);
            drawPrescriptionSection(ctx);
            drawFooter(ctx);

            ctx.close();

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            document.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gerar PDF de prescricao", e);
        }
    }

    private PDImageXObject loadLogo(PDDocument document) throws IOException {
        try (InputStream in = getClass().getClassLoader().getResourceAsStream("branding/vetremoto-logo.png")) {
            if (in == null) {
                return null;
            }
            return PDImageXObject.createFromByteArray(document, IOUtils.toByteArray(in), "vetremoto-logo");
        }
    }

    // --- Cabeçalho / marca d'água -------------------------------------------

    private void drawWatermark(RenderContext ctx) throws IOException {
        String text = "VetRemoto";
        float fontSize = 92f;
        float textWidth = ctx.bold.getStringWidth(text) / 1000f * fontSize;
        float cx = PAGE_WIDTH / 2f;
        float cy = PAGE_HEIGHT / 2f;
        double angle = Math.toRadians(-32);

        PDExtendedGraphicsState transparency = new PDExtendedGraphicsState();
        transparency.setNonStrokingAlphaConstant(0.07f);

        PDPageContentStream cs = ctx.cs;
        cs.saveGraphicsState();
        cs.setGraphicsStateParameters(transparency);
        cs.beginText();
        cs.setFont(ctx.bold, fontSize);
        cs.setNonStrokingColor(TEAL_700);
        Matrix m = Matrix.getRotateInstance(angle, cx, cy);
        m.concatenate(Matrix.getTranslateInstance(-textWidth / 2f, 0));
        cs.setTextMatrix(m);
        cs.showText(text);
        cs.endText();
        cs.restoreGraphicsState();
    }

    private void drawHeader(RenderContext ctx, String docLabel, boolean showLogo) throws IOException {
        float top = ctx.cursorY;
        float logoSize = 34f;

        if (showLogo && ctx.logo != null) {
            ctx.cs.drawImage(ctx.logo, MARGIN_LEFT, top - logoSize, logoSize, logoSize);
        }
        float textX = showLogo ? MARGIN_LEFT + logoSize + 10 : MARGIN_LEFT;

        drawTwoTone(ctx, textX, top - 15, "Vet", "Remoto", ctx.bold, 20, TEAL_700, TEAL_500);
        drawText(ctx, textX, top - 30, "Plataforma de teleatendimento veterinário", ctx.regular, 10.5f, TEXT_MUTED);

        String rightLabel = docLabel.toUpperCase(Locale.ROOT);
        float rightLabelWidth = ctx.bold.getStringWidth(rightLabel) / 1000f * 10.5f;
        drawText(ctx, PAGE_WIDTH - MARGIN_RIGHT - rightLabelWidth, top - 6, rightLabel, ctx.bold, 10.5f, TEAL_700);

        String number = "Nº " + ctx.data.prescriptionId().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        float numberWidth = ctx.mono.getStringWidth(number) / 1000f * 11f;
        drawText(ctx, PAGE_WIDTH - MARGIN_RIGHT - numberWidth, top - 22, number, ctx.mono, 11f, TEXT_MUTED);

        float ruleY = top - 40;
        drawLine(ctx, MARGIN_LEFT, ruleY, PAGE_WIDTH - MARGIN_RIGHT, ruleY, TEAL_700, 1.6f);
        ctx.cursorY = ruleY - 20;
    }

    // --- Bloco de animal / tutor ---------------------------------------------
    // Medido antes de desenhado: cada valor pode quebrar em mais de uma linha
    // (endereço, espécie+raça compridos), então a altura da caixa não pode ser
    // um número fixo — layoutColumn roda uma vez "a seco" (dryRun) só pra somar
    // a altura real de cada coluna, depois roda de novo desenhando de verdade,
    // agora sabendo o fundo/borda certos.

    private record FieldSpec(String label, String value, boolean emphasis) {
    }

    private void drawInfoBlock(RenderContext ctx) throws IOException {
        PrescriptionPdfData d = ctx.data;

        float colGap = 18f;
        float colWidth = (CONTENT_WIDTH - colGap * 2 - 1) / 2f;
        float fieldColGap = 16f;
        float fieldColWidth = (colWidth - fieldColGap) / 2f;

        List<List<FieldSpec>> animalRows = new ArrayList<>(List.of(
                List.of(new FieldSpec("Nome", nvl(d.petNome()), true),
                        new FieldSpec("Espécie e raça", joinNonBlank(", ", d.petEspecie(), d.petRaca()), false)),
                List.of(new FieldSpec("Sexo e idade", joinNonBlank(", ", sexoLabel(d.petSexo()), d.petIdadeAproximada()), false),
                        new FieldSpec("Peso", nvl(d.petPeso()), false))
        ));
        if (d.petMicrochip() != null && !d.petMicrochip().isBlank()) {
            animalRows.add(List.of(new FieldSpec("Microchip", d.petMicrochip(), false)));
        }

        List<List<FieldSpec>> tutorRows = new ArrayList<>(List.of(
                List.of(new FieldSpec("Nome completo", nvl(d.tutorNome()), true)),
                List.of(new FieldSpec("CPF", nvl(d.tutorCpf()), false),
                        new FieldSpec("Telefone", nvl(d.tutorTelefone()), false))
        ));
        if (d.tutorEndereco() != null && !d.tutorEndereco().isBlank()) {
            tutorRows.add(List.of(new FieldSpec("Endereço", d.tutorEndereco(), false)));
        }

        float labelHeight = 24f; // "ANIMAL"/"TUTOR RESPONSÁVEL"
        float leftHeight = labelHeight + layoutColumn(ctx, 0, colWidth, fieldColGap, fieldColWidth, animalRows, 0, false);
        float rightHeight = labelHeight + layoutColumn(ctx, 0, colWidth, fieldColGap, fieldColWidth, tutorRows, 0, false);
        float innerHeight = Math.max(leftHeight, rightHeight);
        float boxHeight = innerHeight + 28f;

        ctx.ensureSpace(boxHeight);
        float boxTop = ctx.cursorY;
        float boxBottom = boxTop - boxHeight;

        drawFilledRect(ctx, MARGIN_LEFT, boxBottom, CONTENT_WIDTH, boxHeight, SURFACE_SUNKEN);
        drawStrokedRect(ctx, MARGIN_LEFT, boxBottom, CONTENT_WIDTH, boxHeight, BORDER_SUBTLE, 0.75f);

        float leftColX = MARGIN_LEFT + 16;
        float rightColX = MARGIN_LEFT + 16 + colWidth + colGap * 2;
        float dividerX = MARGIN_LEFT + 16 + colWidth + colGap;
        drawLine(ctx, dividerX, boxTop - 14, dividerX, boxBottom + 14, BORDER_SUBTLE, 0.75f);

        float y = boxTop - 18;
        drawLabel(ctx, leftColX, y, "ANIMAL");
        drawLabel(ctx, rightColX, y, "TUTOR RESPONSÁVEL");
        y -= 18;

        layoutColumn(ctx, leftColX, colWidth, fieldColGap, fieldColWidth, animalRows, y, true);
        layoutColumn(ctx, rightColX, colWidth, fieldColGap, fieldColWidth, tutorRows, y, true);

        ctx.cursorY = boxBottom - 22;
    }

    /**
     * Desenha (ou só mede, se {@code draw=false}) uma coluna de linhas de campo —
     * cada linha com 1 ou 2 {@link FieldSpec} lado a lado, largura total de cada
     * campo = largura da coluna inteira se sozinho na linha, ou {@code fieldWidth}
     * se dividindo a linha com outro. Devolve a altura total consumida.
     */
    private float layoutColumn(RenderContext ctx, float x, float colWidth, float fieldGap, float fieldWidth,
                                List<List<FieldSpec>> rows, float startY, boolean draw) throws IOException {
        float y = startY;
        for (List<FieldSpec> row : rows) {
            float rowWidth = row.size() == 1 ? colWidth : fieldWidth;
            float maxLines = 1;
            List<List<String>> wrappedPerField = new ArrayList<>();
            for (FieldSpec field : row) {
                PDFont font = field.emphasis() ? ctx.bold : ctx.regular;
                float size = field.emphasis() ? 12.5f : 11f;
                List<String> lines = wrap(field.value(), font, size, rowWidth);
                if (lines.isEmpty()) {
                    lines = List.of("-");
                }
                wrappedPerField.add(lines);
                maxLines = Math.max(maxLines, lines.size());
            }

            if (draw) {
                for (int i = 0; i < row.size(); i++) {
                    FieldSpec field = row.get(i);
                    float fx = x + i * (fieldWidth + fieldGap);
                    PDFont font = field.emphasis() ? ctx.bold : ctx.regular;
                    float size = field.emphasis() ? 12.5f : 11f;
                    drawText(ctx, fx, y, field.label(), ctx.regular, 9f, TEXT_MUTED);
                    float vy = y - 13;
                    for (String line : wrappedPerField.get(i)) {
                        drawText(ctx, fx, vy, line, font, size, TEXT_STRONG);
                        vy -= (size + 3.5f);
                    }
                }
            }

            y -= 13 + maxLines * (row.stream().anyMatch(FieldSpec::emphasis) ? 16f : 14.5f) + 8;
        }
        return startY - y;
    }

    // --- Prescrição -----------------------------------------------------------

    private void drawPrescriptionSection(RenderContext ctx) throws IOException {
        ctx.ensureSpace(30);
        drawText(ctx, MARGIN_LEFT, ctx.cursorY, "Prescrição", ctx.bold, 15f, TEXT_STRONG);
        ctx.cursorY -= 22;

        List<PrescriptionPdfData.Item> items = ctx.data.itens();
        for (int i = 0; i < items.size(); i++) {
            drawPrescriptionItem(ctx, i + 1, items.get(i), i == items.size() - 1);
        }

        if (ctx.data.orientacoes() != null && !ctx.data.orientacoes().isBlank()) {
            drawNotesBox(ctx, ctx.data.orientacoes());
        }
    }

    private void drawPrescriptionItem(RenderContext ctx, int index, PrescriptionPdfData.Item item, boolean last) throws IOException {
        float numberColWidth = 20f;
        float textColX = MARGIN_LEFT + numberColWidth;
        float textColWidth = CONTENT_WIDTH - numberColWidth;

        List<String> titleLines = wrap(item.medicamento(), ctx.bold, 13.5f, textColWidth);
        List<String> qtyLines = item.dosagem() != null && !item.dosagem().isBlank()
                ? wrap("Quantidade: " + item.dosagem(), ctx.regular, 11f, textColWidth) : List.of();
        String instructions = joinNonBlank(", ", item.frequencia(), item.duracao());
        List<String> instructionLines = instructions.isBlank() ? List.of() : wrap(instructions, ctx.regular, 12.5f, textColWidth);

        float blockHeight = titleLines.size() * 16f
                + (qtyLines.isEmpty() ? 0 : qtyLines.size() * 13f + 3)
                + (instructionLines.isEmpty() ? 0 : instructionLines.size() * 15f + 3)
                + (last ? 0 : 14);

        ctx.ensureSpace(blockHeight + 4);

        float startY = ctx.cursorY;
        drawText(ctx, MARGIN_LEFT, startY - 12, index + ".", ctx.mono, 12.5f, TEAL_600);

        float y = startY;
        for (String line : titleLines) {
            drawText(ctx, textColX, y - 12, line, ctx.bold, 13.5f, TEXT_STRONG);
            y -= 16f;
        }
        if (!qtyLines.isEmpty()) {
            y -= 2;
            for (String line : qtyLines) {
                drawText(ctx, textColX, y - 10, line, ctx.regular, 11f, TEXT_MUTED);
                y -= 13f;
            }
        }
        if (!instructionLines.isEmpty()) {
            y -= 2;
            for (String line : instructionLines) {
                drawText(ctx, textColX, y - 11, line, ctx.regular, 12.5f, TEXT_BODY);
                y -= 15f;
            }
        }

        if (!last) {
            float ruleY = y - 6;
            drawLine(ctx, MARGIN_LEFT, ruleY, PAGE_WIDTH - MARGIN_RIGHT, ruleY, BORDER_SUBTLE, 0.75f);
            y = ruleY - 14;
        }

        ctx.cursorY = y;
    }

    private void drawNotesBox(RenderContext ctx, String notes) throws IOException {
        List<String> lines = wrap(notes, ctx.regular, 11.5f, CONTENT_WIDTH - 32);
        float boxHeight = 24 + lines.size() * 15f;
        ctx.ensureSpace(boxHeight + 16);

        float top = ctx.cursorY;
        float bottom = top - boxHeight;
        drawFilledRect(ctx, MARGIN_LEFT, bottom, CONTENT_WIDTH, boxHeight, TEAL_50);
        drawStrokedRect(ctx, MARGIN_LEFT, bottom, CONTENT_WIDTH, boxHeight, TEAL_100, 0.75f);

        drawText(ctx, MARGIN_LEFT + 16, top - 16, "Orientações ao tutor", ctx.bold, 10.5f, TEAL_700);
        float y = top - 32;
        for (String line : lines) {
            drawText(ctx, MARGIN_LEFT + 16, y, line, ctx.regular, 11.5f, TEXT_BODY);
            y -= 15f;
        }

        ctx.cursorY = bottom - 20;
    }

    // --- Rodapé -----------------------------------------------------------

    private void drawFooter(RenderContext ctx) throws IOException {
        float footerHeight = 92f;
        ctx.ensureSpace(footerHeight);

        float top = ctx.cursorY;
        drawLine(ctx, MARGIN_LEFT, top, PAGE_WIDTH - MARGIN_RIGHT, top, BORDER_DEFAULT, 0.75f);
        top -= 16;

        PrescriptionPdfData d = ctx.data;
        String cityDate = joinNonBlank(", ", d.municipioNome(), d.issuedAt().format(DATE_FORMAT));
        drawText(ctx, MARGIN_LEFT, top, cityDate, ctx.regular, 11f, TEXT_MUTED);

        float sigLineY = top - 34;
        drawLine(ctx, MARGIN_LEFT, sigLineY, MARGIN_LEFT + 220, sigLineY, BORDER_STRONG, 0.75f);
        drawText(ctx, MARGIN_LEFT, sigLineY - 15, nvl(d.vetNome()), ctx.bold, 12.5f, TEXT_STRONG);
        drawText(ctx, MARGIN_LEFT, sigLineY - 29, "Médico(a) veterinário(a) · " + nvl(d.vetCrmv()), ctx.regular, 10.5f, TEXT_MUTED);

        float stampWidth = 100f;
        float stampHeight = 56f;
        float stampX = PAGE_WIDTH - MARGIN_RIGHT - stampWidth;
        float stampY = sigLineY - stampHeight + 8;
        drawDashedRect(ctx, stampX, stampY, stampWidth, stampHeight, BORDER_STRONG);
        drawCenteredText(ctx, stampX, stampX + stampWidth, stampY + stampHeight / 2f + 3, "Carimbo", ctx.regular, 10f, TEXT_FAINT);

        float legalY = sigLineY - stampHeight - 6;
        List<String> legalLines = wrap(
                "Documento emitido digitalmente pela plataforma VetRemoto. Validade da receita: 30 dias a partir da data de emissão.",
                ctx.regular, 9f, CONTENT_WIDTH);
        for (String line : legalLines) {
            drawText(ctx, MARGIN_LEFT, legalY, line, ctx.regular, 9f, TEXT_FAINT);
            legalY -= 12f;
        }
    }

    // --- Primitivas de desenho ----------------------------------------------

    private void drawText(RenderContext ctx, float x, float y, String text, PDFont font, float size, Color color) throws IOException {
        PDPageContentStream cs = ctx.cs;
        cs.beginText();
        cs.setFont(font, size);
        cs.setNonStrokingColor(color);
        cs.newLineAtOffset(x, y);
        cs.showText(sanitize(text));
        cs.endText();
    }

    private void drawCenteredText(RenderContext ctx, float xStart, float xEnd, float y, String text, PDFont font, float size, Color color) throws IOException {
        float width = font.getStringWidth(sanitize(text)) / 1000f * size;
        float x = xStart + (xEnd - xStart - width) / 2f;
        drawText(ctx, x, y, text, font, size, color);
    }

    private void drawTwoTone(RenderContext ctx, float x, float y, String a, String b, PDFont font, float size, Color colorA, Color colorB) throws IOException {
        drawText(ctx, x, y, a, font, size, colorA);
        float widthA = font.getStringWidth(a) / 1000f * size;
        drawText(ctx, x + widthA, y, b, font, size, colorB);
    }

    private void drawLabel(RenderContext ctx, float x, float y, String label) throws IOException {
        drawText(ctx, x, y, label, ctx.bold, 9.5f, TEXT_MUTED);
    }

    private void drawLine(RenderContext ctx, float x1, float y1, float x2, float y2, Color color, float width) throws IOException {
        PDPageContentStream cs = ctx.cs;
        cs.setStrokingColor(color);
        cs.setLineWidth(width);
        cs.moveTo(x1, y1);
        cs.lineTo(x2, y2);
        cs.stroke();
    }

    private void drawFilledRect(RenderContext ctx, float x, float y, float width, float height, Color color) throws IOException {
        PDPageContentStream cs = ctx.cs;
        cs.setNonStrokingColor(color);
        cs.addRect(x, y, width, height);
        cs.fill();
    }

    private void drawStrokedRect(RenderContext ctx, float x, float y, float width, float height, Color color, float lineWidth) throws IOException {
        PDPageContentStream cs = ctx.cs;
        cs.setStrokingColor(color);
        cs.setLineWidth(lineWidth);
        cs.addRect(x, y, width, height);
        cs.stroke();
    }

    private void drawDashedRect(RenderContext ctx, float x, float y, float width, float height, Color color) throws IOException {
        PDPageContentStream cs = ctx.cs;
        cs.setStrokingColor(color);
        cs.setLineWidth(0.9f);
        cs.setLineDashPattern(new float[]{3, 2}, 0);
        cs.addRect(x, y, width, height);
        cs.stroke();
        cs.setLineDashPattern(new float[]{}, 0);
    }

    private List<String> wrap(String text, PDFont font, float size, float maxWidth) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        List<String> lines = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String word : sanitize(text).split("\\s+")) {
            String candidate = current.isEmpty() ? word : current + " " + word;
            float width = widthOf(font, candidate, size);
            if (width > maxWidth && !current.isEmpty()) {
                lines.add(current.toString());
                current = new StringBuilder(word);
            } else {
                current = new StringBuilder(candidate);
            }
        }
        if (!current.isEmpty()) {
            lines.add(current.toString());
        }
        return lines;
    }

    private float widthOf(PDFont font, String text, float size) {
        try {
            return font.getStringWidth(text) / 1000f * size;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** WinAnsiEncoding (Helvetica/Courier padrão) não cobre todo Unicode — troca o que escapar. */
    private String sanitize(String text) {
        if (text == null) {
            return "";
        }
        return text.replace('‘', '\'').replace('’', '\'')
                .replace('“', '"').replace('”', '"')
                .replace('–', '-').replace('—', '-');
    }

    private String nvl(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }

    private String joinNonBlank(String separator, String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String part : parts) {
            if (part == null || part.isBlank()) {
                continue;
            }
            if (!sb.isEmpty()) {
                sb.append(separator);
            }
            sb.append(part);
        }
        return sb.isEmpty() ? "-" : sb.toString();
    }

    private String sexoLabel(String sex) {
        if (sex == null) {
            return null;
        }
        return switch (sex) {
            case "male" -> "Macho";
            case "female" -> "Fêmea";
            default -> null;
        };
    }

    /** Estado mutável de renderização — página atual, cursor vertical, paginação automática. */
    private final class RenderContext {
        final PDDocument document;
        final PDFont regular;
        final PDFont bold;
        final PDFont mono;
        final PDImageXObject logo;
        final PrescriptionPdfData data;

        PDPage page;
        PDPageContentStream cs;
        float cursorY;

        RenderContext(PDDocument document, PDFont regular, PDFont bold, PDFont mono, PDImageXObject logo, PrescriptionPdfData data) {
            this.document = document;
            this.regular = regular;
            this.bold = bold;
            this.mono = mono;
            this.logo = logo;
            this.data = data;
        }

        void newPage(boolean firstPage) throws IOException {
            if (cs != null) {
                cs.close();
            }
            page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            cs = new PDPageContentStream(document, page);
            drawWatermark(this);
            cursorY = PAGE_HEIGHT - MARGIN_TOP;
            drawHeader(this, firstPage ? "Receita veterinária" : "Receita veterinária (continuação)", firstPage);
        }

        /** Se o que vem a seguir não cabe até a margem inferior, pula pra próxima página. */
        void ensureSpace(float neededHeight) throws IOException {
            if (cursorY - neededHeight < MARGIN_BOTTOM) {
                newPage(false);
            }
        }

        void close() throws IOException {
            if (cs != null) {
                cs.close();
                cs = null;
            }
        }
    }
}
