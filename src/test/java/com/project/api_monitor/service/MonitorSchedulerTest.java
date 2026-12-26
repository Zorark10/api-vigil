package com.project.api_monitor.service;

import static org.mockito.Mockito.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import com.project.api_monitor.model.Monitor;
import com.project.api_monitor.repository.MonitorRepo;

class MonitorSchedulerTest {
    @Test
    void legacyFastMonitorAndSlowerMonitorKeepTheirOwnCadences() {
        MonitorRepo repo = mock(MonitorRepo.class);
        MonitorKafkaProducer producer = mock(MonitorKafkaProducer.class);
        MonitorScheduler scheduler = new MonitorScheduler(repo, producer);
        when(repo.findByEnabledTrue()).thenReturn(List.of(
            Monitor.builder().id(1).interval(1).build(),
            Monitor.builder().id(2).interval(1200).build()));
        for (int seconds = 0; seconds <= 1200; seconds += 60) scheduler.dispatchDue(seconds);
        verify(producer, times(3)).sendMonitorCheck(1);
        verify(producer, times(2)).sendMonitorCheck(2);
    }

    @Test
    void fullInstanceRejectsAnotherEnabledMonitor() {
        MonitorService service = new MonitorService();
        MonitorRepo repo = mock(MonitorRepo.class);
        org.springframework.test.util.ReflectionTestUtils.setField(service, "monitorRepo", repo);
        when(repo.countByEnabledTrue()).thenReturn(5L);
        org.junit.jupiter.api.Assertions.assertThrows(
            com.project.api_monitor.exception.MonitorCapacityException.class,
            () -> service.addMonitor(Monitor.builder().enabled(true).build(), null));
        verify(repo, never()).save(any());
    }
}
