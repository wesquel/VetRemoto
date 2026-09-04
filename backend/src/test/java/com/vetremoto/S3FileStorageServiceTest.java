package com.vetremoto;

import com.vetremoto.shared.integration.S3FileStorageService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.net.URI;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit test do adaptador S3 — cliente/presigner mockados, nenhuma chamada AWS
 * real. Foca na logica de risco: o shape da chave do objeto (nunca inclui o
 * nome do arquivo do cliente), o Content-Type derivado da extensao e a URL
 * pre-assinada devolvida como esta.
 */
class S3FileStorageServiceTest {

    private final S3Client s3 = mock(S3Client.class);
    private final S3Presigner presigner = mock(S3Presigner.class);
    private final S3FileStorageService service = new S3FileStorageService(s3, presigner, "vetremoto-uploads");

    private static final UUID TENANT = UUID.fromString("11111111-1111-7111-8111-111111111111");
    private static final UUID OWNER = UUID.fromString("22222222-2222-7222-8222-222222222222");

    @Test
    void store_putsObjectWithSanitizedKeyAndContentType() {
        String key = service.store(TENANT, "appointment", OWNER, "exame do rex.PDF", "conteudo".getBytes());

        assertThat(key)
                .startsWith(TENANT + "/appointment/" + OWNER + "/")
                .endsWith(".pdf")
                .doesNotContain("exame", "rex", " ");

        ArgumentCaptor<PutObjectRequest> request = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3).putObject(request.capture(), any(RequestBody.class));
        assertThat(request.getValue().bucket()).isEqualTo("vetremoto-uploads");
        assertThat(request.getValue().key()).isEqualTo(key);
        assertThat(request.getValue().contentType()).isEqualTo("application/pdf");
    }

    @Test
    void store_unknownExtensionFallsBackToOctetStream() {
        service.store(TENANT, "pet", OWNER, "sem-extensao", new byte[] {1, 2, 3});

        ArgumentCaptor<PutObjectRequest> request = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3).putObject(request.capture(), any(RequestBody.class));
        assertThat(request.getValue().contentType()).isEqualTo("application/octet-stream");
        assertThat(request.getValue().key()).doesNotContain("sem-extensao");
    }

    @Test
    void generateSignedUrl_returnsPresignedUrl() throws Exception {
        PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
        when(presigned.url()).thenReturn(URI.create("https://vetremoto-uploads.s3.amazonaws.com/k?sig=abc").toURL());
        when(presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);

        String url = service.generateSignedUrl("tenant/appointment/owner/file.pdf");

        assertThat(url).isEqualTo("https://vetremoto-uploads.s3.amazonaws.com/k?sig=abc");
    }
}
