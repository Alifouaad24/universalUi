export enum TransactionType {
  Cost = 1,
  Sale = 2
}

export interface FinancialClause {
  financialClauseId: number;
  description: string;
  service_id: number | null;
}

export interface FinancialClausePayload {
  description: string;
  service_id: number | null;
}

export interface FinancialBox {
  financialBoxId: number;
  financialClauseId: number | null;
  clause: string | null;
  business_id: number | null;
  globalOrderId: number | null;
  unitId: number | null;
  quantity: number | null;
  amount: number;
  currencyId: number | null;
  transactionType: TransactionType;
  details: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialTotal {
  currencyId: number | null;
  transactionType: TransactionType;
  total: number;
}

export interface FinancialBoxesResponse {
  entries: FinancialBox[];
  totals: FinancialTotal[];
}

/** When unitPrice is sent the server computes amount = quantity * unitPrice. */
export interface FinancialBoxPayload {
  financialClauseId: number;
  business_id: number;
  globalOrderId: number | null;
  unitId: number | null;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
  currencyId: number;
  transactionType: TransactionType;
  details: string | null;
}
