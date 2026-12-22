import { DecimalPipe } from '@angular/common';
import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyModel } from '../../../Models/CurrencyModel';
import {
  FinancialBox, FinancialBoxPayload, FinancialClause, TransactionType
} from '../../../Models/FinancialModel';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { apiErrorMessage } from '../api-error';

interface UnitOption {
  id: number;
  name: string;
}

@Component({
  selector: 'app-add-edit-financial-box',
  templateUrl: './Add-Box.html',
  imports: [FormsModule, RouterLink, DecimalPipe]
})
export class AddEditFinancialBoxComponent implements OnInit {
  readonly TransactionType = TransactionType;

  id: number | null = null;
  private businessId: number | null = null;

  clauseId = signal<number | null>(null);
  transactionType = signal<TransactionType>(TransactionType.Cost);
  currencyId = signal<number | null>(null);
  globalOrderId = signal<number | null>(null);
  unitId = signal<number | null>(null);
  quantity = signal<number | null>(null);
  unitPrice = signal<number | null>(null);
  amount = signal<number | null>(null);
  details = signal('');

  /** Mirrors the server rule: a unit price, when given, replaces the typed amount. */
  calculatedAmount = computed(() => {
    const price = this.unitPrice();
    return price == null ? null : (this.quantity() ?? 0) * price;
  });

  clauses = signal<FinancialClause[]>([]);
  currencies = signal<CurrencyModel[]>([]);
  units = signal<UnitOption[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  saving = signal(false);
  message = signal('');

  constructor(private http: HttpConnectService, private router: Router, private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.getLookups();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.id = Number(id);
      this.getBox(this.id);
    }
  }

  private getLookups(): void {
    const failed = (name: string) => (err: unknown) => {
      console.error(err);
      this.message.set(`Error loading ${name}`);
    };

    this.http.getAllData<FinancialClause[]>('Financial/GetClauses').subscribe({
      next: res => this.clauses.set(res ?? []),
      error: failed('clauses')
    });
    this.http.getAllData<CurrencyModel[]>('Currency').subscribe({
      next: res => this.currencies.set(res ?? []),
      error: failed('currencies')
    });
    this.http.getAllData<any[]>('Unit').subscribe({
      next: res => this.units.set((res ?? []).map(u => ({
        id: u.unitId ?? u.unit_id,
        name: u.description || u.name
      }))),
      error: failed('units')
    });
  }

  private getBox(id: number): void {
    this.loading.set(true);
    this.http.getAllData<FinancialBox>(`Financial/GetBox/${id}`).subscribe({
      next: box => {
        this.businessId = box.business_id;
        this.clauseId.set(box.financialClauseId);
        this.transactionType.set(box.transactionType);
        this.currencyId.set(box.currencyId);
        this.globalOrderId.set(box.globalOrderId);
        this.unitId.set(box.unitId);
        this.quantity.set(box.quantity);
        this.amount.set(box.amount);
        this.details.set(box.details ?? '');
        this.loading.set(false);
      },
      error: err => {
        this.message.set(apiErrorMessage(err, 'Error loading entry'));
        this.loadFailed.set(true);
        this.loading.set(false);
      }
    });
  }

  save(): void {
    if (this.saving()) return;

    // An edited entry stays with its own business; a new one goes to the selected business.
    const businessId = this.businessId ?? (Number(localStorage.getItem('businessId')) || null);
    const clauseId = this.clauseId();
    const currencyId = this.currencyId();
    const quantity = this.quantity();
    const unitPrice = this.unitPrice();
    const amount = this.amount();

    if (businessId == null) return this.message.set('Please select a business first');
    if (clauseId == null) return this.message.set('Please select a clause');
    if (currencyId == null) return this.message.set('Please select a currency');
    if (quantity != null && quantity <= 0) return this.message.set('Quantity must be greater than zero');
    if (unitPrice != null && quantity == null) return this.message.set('Quantity is required with unit price');
    if (unitPrice == null && amount == null) return this.message.set('Please enter an amount or a unit price');
    if ((unitPrice ?? amount ?? 0) < 0) return this.message.set('Amount cannot be negative');

    const payload: FinancialBoxPayload = {
      financialClauseId: clauseId,
      business_id: businessId,
      globalOrderId: this.globalOrderId(),
      unitId: this.unitId(),
      quantity,
      unitPrice,
      amount: unitPrice == null ? amount : null,
      currencyId,
      transactionType: this.transactionType(),
      details: this.details().trim() || null
    };
    const request = this.id != null
      ? this.http.putData(`Financial/EditBox/${this.id}`, payload)
      : this.http.posteData('Financial/AddBox', payload);

    this.message.set('');
    this.saving.set(true);
    request.subscribe({
      next: () => this.router.navigate(['/Home/financial/box']),
      error: err => {
        this.message.set(apiErrorMessage(err, 'Error saving entry'));
        this.saving.set(false);
      }
    });
  }
}
