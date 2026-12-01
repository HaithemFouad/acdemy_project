import type { EntityId, ISODateTime, LocalizedText } from "./common";

/**
 * Multi-Branch & Multi-Currency domain contracts (ADR-002).
 * Does not assume a single country, branch, or currency.
 */

export type CountryCode = string; // ISO 3166-1 alpha-2 (e.g., "EG", "SA", "AE")
export type CurrencyCode = string; // ISO 4217 (e.g., "EGP", "SAR", "USD")
export type BranchId = EntityId;

export type BranchType = "physical" | "virtual";
export type BranchStatus = "active" | "inactive";

export interface Branch {
  id: BranchId;
  code: string;
  name: LocalizedText;
  countryCode: CountryCode;
  timezone: string; // IANA timezone (e.g., "Africa/Cairo", "Asia/Riyadh")
  defaultCurrencyCode: CurrencyCode;
  type: BranchType;
  status: BranchStatus;
}

/**
 * Monetary value preserving exact transaction currency.
 * `amountMinor` stores integer minor units (e.g., piasters/halalas/cents) to avoid floating-point drift.
 */
export interface Money {
  amountMinor: number;
  currencyCode: CurrencyCode;
  minorUnitDecimals?: number;
}

/**
 * Immutable historical exchange-rate snapshot captured at transaction or approval time.
 */
export interface FxSnapshot {
  id: EntityId;
  baseCurrencyCode: CurrencyCode;
  quoteCurrencyCode: CurrencyCode;
  rate: number;
  capturedAt: ISODateTime;
  source: string;
}

export interface MoneyWithFx {
  transactionMoney: Money;
  fxSnapshot?: FxSnapshot;
  reportingEquivalent?: Money;
}

/**
 * Formats a Money value in its own transaction currency without implicit conversion.
 */
export function formatMoney(
  money: Money,
  locale: string = "ar-EG",
): string {
  const decimals = money.minorUnitDecimals ?? 2;
  const majorAmount = money.amountMinor / Math.pow(10, decimals);

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: money.currencyCode,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(majorAmount);
  } catch {
    return `${majorAmount.toFixed(decimals)} ${money.currencyCode}`;
  }
}
