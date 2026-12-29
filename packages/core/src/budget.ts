export type Reservation = { id: string; amountMinor: number };

export class BudgetLedger {
  private reserved = 0;
  private spent = 0;
  constructor(private readonly dailyLimitMinor: number, private readonly paidCallsEnabled: boolean) {}

  reserve(amountMinor: number | null): Reservation {
    if (!this.paidCallsEnabled) throw new Error("Paid calls are disabled.");
    if (amountMinor === null) throw new Error("Unpriced jobs are denied.");
    if (this.spent + this.reserved + amountMinor > this.dailyLimitMinor) throw new Error("Daily budget would be exceeded.");
    this.reserved += amountMinor;
    return { id: `res_${this.reserved}_${amountMinor}`, amountMinor };
  }

  reconcile(reservation: Reservation, actualMinor: number): void {
    this.reserved -= reservation.amountMinor;
    this.spent += actualMinor;
  }

  snapshot() {
    return { reserved: this.reserved, spent: this.spent, limit: this.dailyLimitMinor };
  }
}
