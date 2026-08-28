package com.vetremoto.teleconsultation.service;

import com.vetremoto.appointment.dto.AttachmentResponse;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.shared.domain.FileEntity;
import com.vetremoto.shared.domain.FileOwnerType;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.FileStorageService;
import com.vetremoto.shared.integration.FileValidationService;
import com.vetremoto.shared.repository.FileRepository;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.domain.ConsultationMessage;
import com.vetremoto.teleconsultation.dto.CreateMessageRequest;
import com.vetremoto.teleconsultation.dto.MessageResponse;
import com.vetremoto.teleconsultation.repository.ConsultationMessageRepository;
import com.vetremoto.teleconsultation.repository.ConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

/**
 * Chat de texto + anexos durante a teleconsulta (tutor &lt;-&gt; veterinario). Autorizacao
 * sempre resolve a {@code Consultation} -&gt; {@code Appointment} e reusa
 * {@code AppointmentService.getAppointmentForCurrentActor} — mesma checagem (cidadao dono,
 * vet atribuido, ou staff) ja usada pros anexos do pedido de atendimento.
 */
@Service
@RequiredArgsConstructor
public class ConsultationMessageService {

    private final ConsultationRepository consultationRepository;
    private final ConsultationMessageRepository messageRepository;
    private final AppointmentService appointmentService;
    private final FileRepository fileRepository;
    private final FileStorageService fileStorageService;
    private final FileValidationService fileValidationService;

    @Transactional(readOnly = true)
    public List<MessageResponse> listMessages(UUID consultationId) {
        Consultation consultation = authorize(consultationId);
        return messageRepository.findByConsultationIdOrderByCreatedAtAsc(consultation.getId()).stream()
                .map(MessageResponse::from)
                .toList();
    }

    @Transactional
    public MessageResponse sendMessage(UUID consultationId, CreateMessageRequest request) {
        Consultation consultation = authorize(consultationId);

        ConsultationMessage message = new ConsultationMessage();
        message.setTenantId(consultation.getTenantId());
        message.setConsultationId(consultation.getId());
        message.setSenderUserId(SecurityUtils.getCurrentUserId());
        message.setBody(request.body());
        return MessageResponse.from(messageRepository.save(message));
    }

    @Transactional
    public AttachmentResponse uploadAttachment(UUID consultationId, MultipartFile file) {
        Consultation consultation = authorize(consultationId);

        byte[] content;
        try {
            content = file.getBytes();
        } catch (java.io.IOException e) {
            throw new BusinessRuleException("Falha ao ler o arquivo enviado.");
        }

        String mimeType = fileValidationService.validateDocument(content);
        String s3Key = fileStorageService.store(
                consultation.getTenantId(), "consultation", consultation.getId(), file.getOriginalFilename(), content);

        FileEntity fileEntity = new FileEntity();
        fileEntity.setTenantId(consultation.getTenantId());
        fileEntity.setOwnerType(FileOwnerType.consultation);
        fileEntity.setOwnerId(consultation.getId());
        fileEntity.setS3Key(s3Key);
        fileEntity.setMimeType(mimeType);
        fileEntity.setChecksum(sha256(content));
        fileEntity.setUploadedBy(SecurityUtils.getCurrentUserId());
        FileEntity saved = fileRepository.save(fileEntity);
        return AttachmentResponse.from(saved, fileStorageService);
    }

    @Transactional(readOnly = true)
    public List<AttachmentResponse> listAttachments(UUID consultationId) {
        Consultation consultation = authorize(consultationId);
        return fileRepository.findByOwnerTypeAndOwnerId(FileOwnerType.consultation, consultation.getId()).stream()
                .map(f -> AttachmentResponse.from(f, fileStorageService))
                .toList();
    }

    /** Resolve a consultation e garante que o ator atual pode ve-la (via posse do appointment). */
    private Consultation authorize(UUID consultationId) {
        Consultation consultation = consultationRepository.findById(consultationId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation", consultationId));
        appointmentService.getAppointmentForCurrentActor(consultation.getAppointmentId());
        return consultation;
    }

    private String sha256(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (Exception e) {
            throw new BusinessRuleException("Falha ao processar o arquivo enviado.");
        }
    }
}
