package com.accessflow;

import com.accessflow.history.RequestHistory;
import com.accessflow.model.AccessRequest;
import com.accessflow.service.AccessRequestService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/requests")
public class AccessRequestController {

    private final AccessRequestService service;

    public AccessRequestController(AccessRequestService service) {
        this.service = service;
    }

    // 1. Create a new access request (Employee)
    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody Map<String, String> payload) {
        try {
            String employeeName = payload.get("employeeName");
            String systemName = payload.get("systemName");
            String reason = payload.get("reason");

            AccessRequest created = service.createRequest(employeeName, systemName, reason);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 2. List all access requests (Employee & Manager)
    @GetMapping
    public List<AccessRequest> getAllRequests() {
        return service.getAllRequests();
    }

    // 3. Approve a pending request (Manager)
    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approveRequest(@PathVariable Long id,
                                            @RequestBody(required = false) Map<String, String> payload) {
        try {
            String managerName = (payload != null && payload.get("managerName") != null)
                    ? payload.get("managerName")
                    : "Manager1";
            AccessRequest updated = service.approveRequest(id, managerName);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 4. Reject a pending request with mandatory reason (Manager)
    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectRequest(@PathVariable Long id,
                                           @RequestBody Map<String, String> payload) {
        try {
            String managerName = payload.getOrDefault("managerName", "Manager1");
            String rejectionReason = payload.get("rejectionReason");
            AccessRequest updated = service.rejectRequest(id, managerName, rejectionReason);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 5. Fetch chronological audit history for a request
    @GetMapping("/{id}/history")
    public ResponseEntity<?> getRequestHistory(@PathVariable Long id) {
        try {
            List<RequestHistory> history = service.getHistory(id);
            return ResponseEntity.ok(history);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        }
    }
}