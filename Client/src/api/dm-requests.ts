import { apiFetch } from "@/lib/api-client";

export type DmRequest = {
  id: string;
  chatId: string;
  creatorId: string;
  userId: string;
  status: "pending" | "completed" | "refunded" | "failed" | "expired";
  expiresAt: string;
  paymentMint: string;
  amount: string;
  requestPda: string;
  escrowTokenAccount: string;
  createTxSignature?: string | null;
  completeTxSignature?: string | null;
  refundTxSignature?: string | null;
};

export type PreparedDmPayment = {
  success: true;
  orderId: string;
  requestPda: string;
  escrowTokenAccount: string;
  config: string;
  admin: string;
  authorityEpoch: string;
  buyer: string;
  creator: string;
  source: string;
  paymentMint: string;
  amount: string;
  expiresAt: string;
  chatId: string;
  creatorId: string;
};

export function prepareDmPayment(token: string, input: { chatId: string; creatorId: string; content: string }) {
  return apiFetch<PreparedDmPayment>("/dm-requests/prepare", { method: "POST", body: JSON.stringify(input) }, token);
}

export function adminSignDmPayment(token: string, input: {
  unsignedTransaction: string;
  chatId: string;
  creatorId: string;
  orderId: string;
  requestPda: string;
  paymentMint: string;
  amount: string;
  expiresAt: string;
}) {
  return apiFetch<{ success: true; signedTransaction: string }>("/dm-requests/admin-sign", { method: "POST", body: JSON.stringify(input) }, token);
}

export function submitDmPayment(token: string, input: {
  signature: string;
  chatId: string;
  creatorId: string;
  content: string;
  orderId: string;
  requestPda: string;
  escrowTokenAccount: string;
  paymentMint: string;
  amount: string;
  expiresAt: string;
}) {
  return apiFetch<{ success: true; signature: string }>("/dm-requests/submit", { method: "POST", body: JSON.stringify(input) }, token);
}

export function prepareDmSettlement(token: string, requestId: string, refund: boolean) {
  return apiFetch<{ success: true; transaction: string; requestId: string; participant: string; refund: boolean }>(
    `/dm-requests/${requestId}/settlement/prepare`,
    { method: "POST", body: JSON.stringify({ refund }) },
    token,
  );
}

export function submitDmSettlement(token: string, requestId: string, input: { refund: boolean; signature: string; content?: string }) {
  return apiFetch<{ success: true; signature: string }>(
    `/dm-requests/${requestId}/settlement/submit`,
    { method: "POST", body: JSON.stringify(input) },
    token,
  );
}

export function getMyDmRequests(token: string) {
  return apiFetch<{ success: true; dmRequests: DmRequest[] }>("/dm-requests", {}, token);
}
