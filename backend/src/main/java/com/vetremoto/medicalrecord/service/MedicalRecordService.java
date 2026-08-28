package com.vetremoto.medicalrecord.service;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.repository.AppointmentRepository;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.audit.domain.AuditAction;
import com.vetremoto.audit.event.AuditEvent;
import com.vetremoto.audit.service.AuditService;
import com.vetremoto.medicalrecord.domain.MedicalRecord;
import com.vetremoto.medicalrecord.dto.CreateMedicalRecordRequest;
import com.vetremoto.medicalrecord.dto.UpdateMedicalRecordRequest;
import com.vetremoto.medicalrecord.repository.MedicalRecordRepository;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.Tutor;
import com.vetremoto.pets.repository.PetRepository;
import com.vetremoto.pets.repository.TutorRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ConflictException;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.repository.ConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MedicalRecordService {

    private final MedicalRecordRepository medicalRecordRepository;
    private final ConsultationRepository consultationRepository;
    private final AppointmentRepository appointmentRepository;
    private final PetRepository petRepository;
    private final TutorRepository tutorRepository;
    private final AppointmentService appointmentService;
    private final AuditService auditService;

    @Transactional
    public MedicalRecord create(CreateMedicalRecordRequest request) {
        if (medicalRecordRepository.findByConsultationId(request.consultationId()).isPresent()) {
            throw new ConflictException("Ja existe prontuario para esta consultation.");
        }

        Consultation consultation = consultationRepository.findById(request.consultationId())
                .orElseThrow(() -> new ResourceNotFoundException("Consultation", request.consultationId()));
        Appointment appointment = appointmentRepository.findById(consultation.getAppointmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", consultation.getAppointmentId()));

        Veterinarian vet = appointmentService.currentVeterinarian();
        if (appointment.getVetId() == null || !appointment.getVetId().equals(vet.getId())) {
            throw new ForbiddenException("Consultation nao atribuida a este veterinario.");
        }

        MedicalRecord record = new MedicalRecord();
        record.setTenantId(appointment.getTenantId());
        record.setPetId(appointment.getPetId());
        record.setConsultationId(consultation.getId());
        record.setVetId(vet.getId());
        record.setCreatedBy(SecurityUtils.getCurrentUserId());
        applyFields(record, request.queixa(), request.anamnese(), request.avaliacao(),
                request.diagnostico(), request.conduta());

        return medicalRecordRepository.save(record);
    }

    @Transactional
    public MedicalRecord getByIdWithAudit(UUID id) {
        MedicalRecord record = getRecordForCurrentActor(id);
        auditService.record(AuditEvent.of(
                SecurityUtils.getCurrentUserId(), record.getTenantId(),
                AuditAction.read_sensitive, "medical_record", record.getId()));
        return record;
    }

    /**
     * Resolve o prontuario pela {@code consultation_id} — unico jeito do veterinario
     * recuperar o formulario depois de um F5 no meio de um atendimento ja iniciado
     * (antes so existia busca por {@code id} do proprio prontuario, que o cliente so
     * conhece se acabou de cria-lo na mesma sessao). Ver debitos-tecnicos.md item 0.
     */
    @Transactional
    public MedicalRecord getByConsultationForCurrentActor(UUID consultationId) {
        MedicalRecord record = medicalRecordRepository.findByConsultationId(consultationId)
                .orElseThrow(() -> new ResourceNotFoundException("MedicalRecord para consultation", consultationId));
        assertCanViewPet(record.getPetId());
        auditService.record(AuditEvent.of(
                SecurityUtils.getCurrentUserId(), record.getTenantId(),
                AuditAction.read_sensitive, "medical_record", record.getId()));
        return record;
    }

    @Transactional
    public MedicalRecord update(UUID id, UpdateMedicalRecordRequest request) {
        MedicalRecord record = getRecordForCurrentActor(id);
        Consultation consultation = consultationRepository.findById(record.getConsultationId())
                .orElseThrow(() -> new ResourceNotFoundException("Consultation", record.getConsultationId()));

        if (consultation.getEndedAt() != null) {
            throw new BusinessRuleException("Consultation encerrada — prontuario nao pode mais ser editado.");
        }

        applyFields(record, request.queixa(), request.anamnese(), request.avaliacao(),
                request.diagnostico(), request.conduta());
        return medicalRecordRepository.save(record);
    }

    @Transactional(readOnly = true)
    public Page<MedicalRecord> getPetTimeline(UUID petId, Pageable pageable) {
        assertCanViewPet(petId);
        return medicalRecordRepository.findByPetIdOrderByCreatedAtDesc(petId, pageable);
    }

    private MedicalRecord getRecordForCurrentActor(UUID id) {
        MedicalRecord record = medicalRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("MedicalRecord", id));
        assertCanViewPet(record.getPetId());
        return record;
    }

    private void assertCanViewPet(UUID petId) {
        if (SecurityUtils.hasRole("veterinarian")) {
            return; // RLS ja restringe ao tenant; qualquer vet do tenant pode ver.
        }
        Pet pet = petRepository.findById(petId)
                .orElseThrow(() -> new ResourceNotFoundException("Pet", petId));
        Tutor tutor = tutorRepository.findByUserId(SecurityUtils.getCurrentUserId()).orElse(null);
        if (tutor == null || !pet.getTutorId().equals(tutor.getId())) {
            throw new ForbiddenException("Prontuario nao pertence ao tutor autenticado.");
        }
    }

    private void applyFields(MedicalRecord record, String queixa, String anamnese,
                              String avaliacao, String diagnostico, String conduta) {
        if (queixa != null) record.setQueixa(queixa);
        if (anamnese != null) record.setAnamnese(anamnese);
        if (avaliacao != null) record.setAvaliacao(avaliacao);
        if (diagnostico != null) record.setDiagnostico(diagnostico);
        if (conduta != null) record.setConduta(conduta);
    }
}
