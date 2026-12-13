package com.prabha.landmarks.notification;

/** Published when a new customer account is created; emails go out after the transaction commits. */
public record UserRegisteredEvent(Long userId) {}
