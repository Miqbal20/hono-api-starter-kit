export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}

export function successResponse<T>(data: T) {
  return { success: true as const, data };
}

export function paginatedResponse<T>(data: T[], pagination: Pagination) {
  return { success: true as const, data, meta: { pagination } };
}

export function errorResponse(code: string, message: string, details?: unknown) {
  return {
    success: false as const,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
}
