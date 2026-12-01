/**
 * Shared backend-agnostic primitive domain types for Admin V2.
 */

export type EntityId = string;
export type ISODateTime = string;

export interface LocalizedText {
  ar: string;
  en?: string;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
