package com.accessflow.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.accessflow.model.AccessRequest;

public interface AccessRequestRepository extends JpaRepository<AccessRequest, Long> {

}