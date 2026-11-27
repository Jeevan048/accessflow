package com.accessflow.history.repository;

import com.accessflow.history.RequestHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequestHistoryRepository
        extends JpaRepository<RequestHistory, Long> {

    List<RequestHistory> findByRequestIdOrderByTimestampAsc(Long requestId);
}