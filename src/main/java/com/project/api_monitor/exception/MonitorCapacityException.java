package com.project.api_monitor.exception;

public class MonitorCapacityException extends RuntimeException {
    public MonitorCapacityException() {
        super("All five monitoring slots are in use. Save this monitor as disabled or disable another monitor first.");
    }
}
