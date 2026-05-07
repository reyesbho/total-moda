package com.totalmoda.report.client;

import java.util.List;

public record PageResponse<T>(List<T> content, int totalPages, long totalElements) {}
