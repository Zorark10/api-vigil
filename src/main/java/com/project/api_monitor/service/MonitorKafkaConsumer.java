package com.project.api_monitor.service;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.project.api_monitor.model.Monitor;
import com.project.api_monitor.repository.MonitorRepo;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class MonitorKafkaConsumer {

	private final MonitorRepo monitorRepo;
	private final HealthCheckService healthCheckService;

	@KafkaListener(topics = "monitor-checks",
					groupId = "monitor-check-group")
	public void receiveMessage(String message) {
		Integer monitorId = Integer.valueOf(message);

        monitorRepo.findById(monitorId)
                .filter(Monitor::isEnabled)
                .ifPresent(healthCheckService::monitorCheck);

	}
}
