package com.project.api_monitor.service;

import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import com.project.api_monitor.model.Monitor;
import com.project.api_monitor.repository.MonitorRepo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class MonitorScheduler {
    private final MonitorRepo monitorRepo;
    private final MonitorKafkaProducer producer;
    private final Map<Integer, Long> lastDispatch = new HashMap<>();

    @Scheduled(cron = "0 * * * * *")
    public void scheduler() {
        dispatchDue(Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MINUTES).getEpochSecond());
    }

    void dispatchDue(long now) {
        Set<Integer> active = new HashSet<>();
        for (Monitor monitor : monitorRepo.findByEnabledTrue()) {
            int id = monitor.getId();
            active.add(id);
            Long previous = lastDispatch.get(id);
            if (previous == null || now - previous >= monitor.getInterval()) {
                producer.sendMonitorCheck(id);
                log.info("Scheduled check for monitor {} at {}", id, Instant.ofEpochSecond(now));
                lastDispatch.put(id, now);
            }
        }
        lastDispatch.keySet().retainAll(active);
    }
}
