package com.accessflow;

import com.accessflow.history.RequestHistory;
import com.accessflow.model.AccessRequest;
import com.accessflow.model.RequestStatus;
import com.accessflow.service.AccessRequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AccessRequestServiceTest {

    @Autowired
    private AccessRequestService service;

    @Test
    void test1_createRequestSetsPendingStatusAndLogsAuditHistory() {
        AccessRequest created = service.createRequest(
                "Jeevan MR",
                "GitHub",
                "Need repository access for deployment"
        );

        assertNotNull(created.getId());
        assertEquals("Jeevan MR", created.getEmployeeName());
        assertEquals("GitHub", created.getSystemName());
        assertEquals(RequestStatus.PENDING, created.getStatus());

        List<RequestHistory> history = service.getHistory(created.getId());
        assertEquals(1, history.size());
        assertEquals("CREATED", history.get(0).getAction());
    }

    @Test
    void test2_approvePendingRequestUpdatesStatusAndAuditLog() {
        AccessRequest created = service.createRequest(
                "Harshith K",
                "Slack",
                "Team communication"
        );

        AccessRequest approved = service.approveRequest(created.getId(), "Manager1");

        assertEquals(RequestStatus.APPROVED, approved.getStatus());
        assertEquals("Manager1", approved.getDecidedBy());
        assertNotNull(approved.getDecidedAt());

        List<RequestHistory> history = service.getHistory(created.getId());
        assertEquals(2, history.size());
        assertEquals("APPROVED", history.get(1).getAction());
    }

    @Test
    void test3_rejectPendingRequestWithReasonSucceeds() {
        AccessRequest created = service.createRequest(
                "Indushree",
                "AWS",
                "Production root access"
        );

        AccessRequest rejected = service.rejectRequest(
                created.getId(),
                "Manager1",
                "Least-privilege policy violation"
        );

        assertEquals(RequestStatus.REJECTED, rejected.getStatus());
        assertEquals("Least-privilege policy violation", rejected.getRejectionReason());

        List<RequestHistory> history = service.getHistory(created.getId());
        assertEquals(2, history.size());
        assertEquals("REJECTED", history.get(1).getAction());
    }

    @Test
    void test4_rejectWithoutReasonThrowsValidationError() {
        AccessRequest created = service.createRequest(
                "Jeevan MR",
                "GitHub",
                "Repo access"
        );

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> service.rejectRequest(created.getId(), "Manager1", "   ")
        );

        assertTrue(ex.getMessage().toLowerCase().contains("mandatory"));
    }

    @Test
    void test5_cannotApproveAlreadyApprovedRequest() {
        AccessRequest created = service.createRequest(
                "Harshith K",
                "Google Workspace",
                "Docs access"
        );
        service.approveRequest(created.getId(), "Manager1");

        assertThrows(
                IllegalStateException.class,
                () -> service.approveRequest(created.getId(), "Manager2")
        );
    }
}