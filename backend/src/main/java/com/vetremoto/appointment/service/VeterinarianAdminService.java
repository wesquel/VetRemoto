package com.vetremoto.appointment.service;

import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.dto.CreateVeterinarianRequest;
import com.vetremoto.appointment.dto.UpdateVeterinarianByAdminRequest;
import com.vetremoto.appointment.dto.UpdateVeterinarianSelfRequest;
import com.vetremoto.appointment.dto.VeterinarianAdminResponse;
import com.vetremoto.appointment.dto.VeterinarianSelfResponse;
import com.vetremoto.appointment.repository.VeterinarianRepository;
import com.vetremoto.identity.domain.Role;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.domain.UserRole;
import com.vetremoto.identity.repository.RoleRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.identity.repository.UserRoleRepository;
import com.vetremoto.shared.exception.ConflictException;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Cadastro e gestao de veterinarios pela prefeitura ({@code municipal_admin}/
 * {@code municipal_manager}), mais a auto-edicao limitada do proprio vet.
 *
 * <p>Reproduz de forma real (com validacao de e-mail unico, hash de senha, etc.)
 * o que {@code DevDataSeeder.doSeedUser} faz manualmente so pra dado de teste:
 * criar o {@code User} (login) + a concessao de role {@code veterinarian} +
 * o perfil profissional em {@code veterinarians} — as tres coisas juntas, numa
 * unica transacao, ja que hoje nao existe nenhum outro fluxo de criacao de
 * conta no sistema.</p>
 */
@Service
@RequiredArgsConstructor
public class VeterinarianAdminService {

    private static final String VETERINARIAN_ROLE_CODE = "veterinarian";

    private final VeterinarianRepository veterinarianRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public Veterinarian create(CreateVeterinarianRequest request) {
        UUID tenantId = TenantContext.getRequired();

        if (userRepository.existsByEmailIgnoreCaseAndTenantId(request.email(), tenantId)) {
            throw new ConflictException("Ja existe um usuario com este e-mail neste municipio.");
        }

        User user = new User();
        user.setTenantId(tenantId);
        user.setFullName(request.fullName());
        user.setEmail(request.email());
        user.setPhone(request.phone());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setStatus(User.UserStatus.active);
        user = userRepository.save(user);

        UserRole grant = new UserRole();
        grant.setUserId(user.getId());
        grant.setRoleId(resolveVeterinarianRoleId());
        grant.setTenantId(tenantId);
        userRoleRepository.save(grant);

        Veterinarian vet = new Veterinarian();
        vet.setTenantId(tenantId);
        vet.setUserId(user.getId());
        vet.setCrmv(request.crmv());
        vet.setSpecialties(request.specialties());
        vet.setAvailabilityStatus(AvailabilityStatus.away);
        return veterinarianRepository.save(vet);
    }

    /**
     * RLS ja restringe `veterinarians`/`users` ao tenant do admin autenticado.
     *
     * <p>{@code Veterinarian} nao tem "fullName" nem "status" como propriedade JPA
     * propria — os dois mostrados em {@code VeterinarianAdminResponse} vem do
     * {@code User} associado (FK crua {@code userId}, sem associacao mapeada;
     * {@code status} aqui e o status da CONTA — active/inactive/suspended — nao
     * confundir com {@code Veterinarian.availabilityStatus}, que e outro campo e
     * nao aparece na coluna "Status" da tela). Em vez de forcar o frontend a
     * conhecer esses detalhes de schema, o {@code Sort} recebido e traduzido aqui
     * antes de chegar ao repositorio.</p>
     */
    @Transactional(readOnly = true)
    public Page<Veterinarian> listForTenant(Pageable pageable) {
        return veterinarianRepository.findAllWithUserJoin(remapSort(pageable));
    }

    private static Pageable remapSort(Pageable pageable) {
        if (pageable.getSort().isUnsorted()) {
            return pageable;
        }
        List<Sort.Order> orders = pageable.getSort().stream()
                .map(order -> switch (order.getProperty()) {
                    case "fullName" -> order.withProperty("u.fullName");
                    case "status" -> order.withProperty("u.status");
                    default -> order;
                })
                .toList();
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(orders));
    }

    @Transactional(readOnly = true)
    public Veterinarian getById(UUID id) {
        return veterinarianRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Veterinarian", id));
    }

    @Transactional
    public Veterinarian updateByAdmin(UUID id, UpdateVeterinarianByAdminRequest request) {
        Veterinarian vet = getById(id);
        User user = userRepository.findById(vet.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", vet.getUserId()));

        if (request.fullName() != null) user.setFullName(request.fullName());
        if (request.email() != null) user.setEmail(request.email());
        if (request.phone() != null) user.setPhone(request.phone());
        if (request.status() != null) user.setStatus(request.status());
        if (request.password() != null) user.setPasswordHash(passwordEncoder.encode(request.password()));
        userRepository.save(user);

        if (request.crmv() != null) vet.setCrmv(request.crmv());
        if (request.specialties() != null) vet.setSpecialties(request.specialties());
        return veterinarianRepository.save(vet);
    }

    public User userFor(Veterinarian vet) {
        return userRepository.findById(vet.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", vet.getUserId()));
    }

    @Transactional(readOnly = true)
    public VeterinarianSelfResponse getSelf() {
        Veterinarian vet = currentVeterinarianProfile();
        return VeterinarianSelfResponse.from(vet, userFor(vet));
    }

    @Transactional
    public VeterinarianSelfResponse updateSelf(UpdateVeterinarianSelfRequest request) {
        Veterinarian vet = currentVeterinarianProfile();
        User user = userFor(vet);

        if (request.phone() != null) {
            user.setPhone(request.phone());
            userRepository.save(user);
        }
        if (request.availabilityStatus() != null) {
            vet.setAvailabilityStatus(request.availabilityStatus());
            veterinarianRepository.save(vet);
        }
        return VeterinarianSelfResponse.from(vet, user);
    }

    private Veterinarian currentVeterinarianProfile() {
        return veterinarianRepository.findByUserId(SecurityUtils.getCurrentUserId())
                .orElseThrow(() -> new ForbiddenException("Usuario nao e um veterinario cadastrado."));
    }

    private UUID resolveVeterinarianRoleId() {
        Role role = roleRepository.findByCode(VETERINARIAN_ROLE_CODE)
                .orElseThrow(() -> new IllegalStateException(
                        "Role 'veterinarian' nao encontrada — V11__Seed_Roles_And_Permissions.sql rodou?"));
        return role.getId();
    }
}
