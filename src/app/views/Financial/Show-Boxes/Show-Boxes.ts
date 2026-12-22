import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ModalModule } from '@coreui/angular';
import { IconModule } from '@coreui/icons-angular';
import { Subscription } from 'rxjs';
import { BusinessContextService } from '../../../core/Services/business-context.service';
import { CurrencyModel } from '../../../Models/CurrencyModel';
import {
  FinancialBox, FinancialBoxesResponse, FinancialTotal, TransactionType
} from '../../../Models/FinancialModel';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { apiErrorMessage } from '../api-error';

interface CurrencySummary {
  currencyId: number | null;
  cost: number;
  sale: number;
}

@Component({
  selector: 'app-show-financial-boxes',
  templateUrl: './Show-Boxes.html',
  imports: [FormsModule, RouterLink, ModalModule, IconModule, DatePipe, DecimalPipe]
})
export class ShowFinancialBoxesComponent implements OnInit, OnDestroy {
  readonly TransactionType = TransactionType;

  entries = signal<FinancialBox[]>([]);
  totals = signal<FinancialTotal[]>([]);
  currencies = signal<CurrencyModel[]>([]);
  loading = signal(false);
  message = signal('');

  globalOrderId: number | null = null;
  from = '';
  to = '';

  selected = signal<FinancialBox | null>(null);
  showDeleteModal = signal(false);
  deleting = signal(false);
  deleteError = signal('');

  /** One row per currency: amounts in different currencies are never added together. */
  summaries = computed<CurrencySummary[]>(() => {
    const byCurrency = new Map<number | null, CurrencySummary>();
    for (const t of this.totals()) {
      const row = byCurrency.get(t.currencyId) ?? { currencyId: t.currencyId, cost: 0, sale: 0 };
      if (t.transactionType === TransactionType.Sale) row.sale += t.total;
      else row.cost += t.total;
      byCurrency.set(t.currencyId, row);
    }
    return [...byCurrency.values()];
  });

  private businessId: number | null = null;
  private businessSub?: Subscription;
  private listSub?: Subscription;

  constructor(private http: HttpConnectService, private businessCtx: BusinessContextService) { }

  ngOnInit(): void {
    this.http.getAllData<CurrencyModel[]>('Currency').subscribe({
      next: res => this.currencies.set(res ?? []),
      error: err => console.error(err)
    });

    this.businessSub = this.businessCtx.getCurrentBusiness().subscribe(business => {
      this.businessId = Number(business?.business_id ?? localStorage.getItem('businessId')) || null;
      this.getBoxes();
    });
  }

  ngOnDestroy(): void {
    this.businessSub?.unsubscribe();
    this.listSub?.unsubscribe();
  }

  getBoxes(): void {
    this.listSub?.unsubscribe();
    this.entries.set([]);
    this.totals.set([]);
    this.message.set('');
    this.loading.set(false);

    if (this.businessId == null) {
      this.message.set('Please select a business first');
      return;
    }
    if (this.from && this.to && this.from > this.to) {
      this.message.set('"From" date must be before "To" date');
      return;
    }

    const params = new URLSearchParams();
    if (this.globalOrderId != null) params.set('globalOrderId', String(this.globalOrderId));
    if (this.from) params.set('from', this.from);
    if (this.to) params.set('to', this.to);
    const query = params.toString();

    this.loading.set(true);
    this.listSub = this.http
      .getAllData<FinancialBoxesResponse>(`Financial/GetBoxes/${this.businessId}${query ? '?' + query : ''}`)
      .subscribe({
        next: res => {
          this.entries.set(res.entries);
          this.totals.set(res.totals);
          this.loading.set(false);
        },
        error: err => {
          this.message.set(apiErrorMessage(err, 'Error loading financial box'));
          this.loading.set(false);
        }
      });
  }

  resetFilters(): void {
    this.globalOrderId = null;
    this.from = '';
    this.to = '';
    this.getBoxes();
  }

  currencyCode(id: number | null): string {
    if (id == null) return '—';
    return this.currencies().find(c => c.currencyId === id)?.code ?? `#${id}`;
  }

  confirmDelete(entry: FinancialBox): void {
    this.selected.set(entry);
    this.deleteError.set('');
    this.showDeleteModal.set(true);
  }

  deleteBox(): void {
    const entry = this.selected();
    if (!entry || this.deleting()) return;

    this.deleting.set(true);
    this.http.deleteData(`Financial/DeleteBox/${entry.financialBoxId}`).subscribe({
      next: () => {
        this.deleting.set(false);
        this.showDeleteModal.set(false);
        this.getBoxes();
      },
      error: err => {
        this.deleting.set(false);
        this.deleteError.set(apiErrorMessage(err, 'Error deleting entry'));
      }
    });
  }
}
