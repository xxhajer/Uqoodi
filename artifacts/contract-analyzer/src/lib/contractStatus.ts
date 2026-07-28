export interface ContractStatus {
  label: string;
  bg: string;
  text: string;
  dot: string;
  /** ISO date string or null */
  expirationDate?: string | null;
}

/**
 * Compute contract status from the AI-extracted expirationDate.
 * Falls back to scoreColor if expirationDate is absent.
 *
 * Rules:
 *  - expirationDate < today             → Expired  (منتهي)
 *  - expirationDate within 3 months     → Expiring Soon (ينتهي قريباً)
 *  - expirationDate > 3 months away     → Active (نشط)
 *  - No expirationDate + green score    → Active
 *  - No expirationDate + yellow/gold    → Expiring Soon
 *  - No expirationDate + red score      → Expired
 */
export function getContractStatus(contract: {
  expirationDate?: string | null;
  scoreColor: string;
}): ContractStatus {
  const ACTIVE: ContractStatus    = { label: "نشط",          bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" };
  const EXPIRING: ContractStatus  = { label: "ينتهي قريباً", bg: "bg-amber-50",   text: "text-amber-700",   dot: "bg-amber-500"   };
  const EXPIRED: ContractStatus   = { label: "منتهي",        bg: "bg-red-50",     text: "text-red-700",     dot: "bg-red-500"     };

  if (contract.expirationDate) {
    const expiry = new Date(contract.expirationDate);
    // Reject invalid dates
    if (!isNaN(expiry.getTime())) {
      const now = new Date();
      const threeMonths = new Date();
      threeMonths.setMonth(threeMonths.getMonth() + 3);

      if (expiry < now)          return { ...EXPIRED,  expirationDate: contract.expirationDate };
      if (expiry <= threeMonths) return { ...EXPIRING, expirationDate: contract.expirationDate };
      return { ...ACTIVE, expirationDate: contract.expirationDate };
    }
  }

  // Fallback: derive from AI score colour
  if (contract.scoreColor === "green") return ACTIVE;
  if (contract.scoreColor === "red")   return EXPIRED;
  return EXPIRING;
}
