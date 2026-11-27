package com.accessflow.service;

import com.accessflow.history.RequestHistory;
import com.accessflow.history.repository.RequestHistoryRepository;
import com.accessflow.model.AccessRequest;
import com.accessflow.model.RequestStatus;
import com.accessflow.repository.AccessRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class AccessRequestService {

    private static final Set<String> ALLOWED_SYSTEMS =
            Set.of("GitHub", "AWS", "Slack", "Google Workspace");

    private final AccessRequestRepository requestRepository;
    private final RequestHistoryRepository historyRepository;

    public AccessRequestService(AccessRequestRepository requestRepository,
                                RequestHistoryRepository historyRepository) {
        this.requestRepository = requestRepository;
        this.historyRepository = historyRepository;
    }

    public AccessRequest createRequest(String employeeName,
                                       String systemName,
                                       String reason) {
        if (employeeName == null || employeeName.trim().isEmpty()) {
            throw new IllegalArgumentException("Employee name is required.");
        }
        if (systemName == null || !ALLOWED_SYSTEMS.contains(systemName.trim())) {
            throw new IllegalArgumentException("System must be one of: GitHub, AWS, Slack, Google Workspace.");
        }
        if (reason == null || reason.trim().isEmpty()) {
            throw new IllegalArgumentException("Reason is required.");
        }

        String cleanEmployee = employeeName.trim();
        String cleanSystem = systemName.trim();
        String cleanReason = reason.trim();

        AccessRequest request = new AccessRequest();
        request.setEmployeeName(cleanEmployee);
        request.setSystemName(cleanSystem);
        request.setReason(cleanReason);
        request.setStatus(RequestStatus.PENDING);
        request.setCreatedAt(LocalDateTime.now());

        AccessRequest savedRequest = requestRepository.save(request);

        RequestHistory history = new RequestHistory(
                savedRequest.getId(),
                cleanEmployee,
                "CREATED",
                "Access request created for " + cleanSystem + " (" + cleanReason + ")",
                LocalDateTime.now()
        );
        historyRepository.save(history);

        return savedRequest;
    }

    public List<AccessRequest> getAllRequests() {
        return requestRepository.findAll();
    }

    public List<RequestHistory> getHistory(Long requestId) {
        if (!requestRepository.existsById(requestId)) {
            throw new IllegalArgumentException("Request not found with id: " + requestId);
        }
        return historyRepository.findByRequestIdOrderByTimestampAsc(requestId);
    }

    public AccessRequest approveRequest(Long requestId, String managerName) {
        AccessRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Request not found with id: " + requestId));

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new IllegalStateException("Only PENDING requests can be approved.");
        }

        String actor = (managerName == null || managerName.trim().isEmpty())
                ? "Manager1"
                : managerName.trim();

        request.setStatus(RequestStatus.APPROVED);
        request.setDecidedBy(actor);
        request.setDecidedAt(LocalDateTime.now());

        AccessRequest savedRequest = requestRepository.save(request);

        RequestHistory history = new RequestHistory(
                savedRequest.getId(),
                actor,
                "APPROVED",
                "Approved access to " + savedRequest.getSystemName(),
                LocalDateTime.now()
        );
        historyRepository.save(history);

        return savedRequest;
    }

    public AccessRequest rejectRequest(Long requestId,
                                       String managerName,
                                       String rejectionReason) {
        AccessRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Request not found with id: " + requestId));

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new IllegalStateException("Only PENDING requests can be rejected.");
        }

        if (rejectionReason == null || rejectionReason.trim().isEmpty()) {
            throw new IllegalArgumentException("Rejection reason is mandatory.");
        }

        String actor = (managerName == null || managerName.trim().isEmpty())
                ? "Manager1"
                : managerName.trim();
        String cleanRejectionReason = rejectionReason.trim();

        request.setStatus(RequestStatus.REJECTED);
        request.setDecidedBy(actor);
        request.setDecidedAt(LocalDateTime.now());
        request.setRejectionReason(cleanRejectionReason);

        AccessRequest savedRequest = requestRepository.save(request);

        RequestHistory history = new RequestHistory(
                savedRequest.getId(),
                actor,
                "REJECTED",
                "Rejected access: " + cleanRejectionReason,
                LocalDateTime.now()
        );
        historyRepository.save(history);

        return savedRequest;
    }
}