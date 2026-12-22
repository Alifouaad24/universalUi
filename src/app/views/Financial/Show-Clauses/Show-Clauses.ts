import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ModalModule } from '@coreui/angular';
import { IconModule } from '@coreui/icons-angular';
import { Subscription } from 'rxjs';
import { FinancialClause } from '../../../Models/FinancialModel';
import { ServiceModel } from '../../../Models/ServiceModel';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { apiErrorMessage } from '../api-error';

@Component({
  selector: 'app-show-financial-clauses',
  templateUrl: './Show-Clauses.html',
  imports: [FormsModule, RouterLink, ModalModule, IconModule]
})
export class ShowFinancialClausesComponent implements OnInit, OnDestroy {
  clauses = signal<FinancialClause[]>([]);
  services = signal<ServiceModel[]>([]);
  loading = signal(false);
  message = signal('');

  serviceId: number | null = null;

  selected = signal<FinancialClause | null>(null);
  showDeleteModal = signal(false);
  deleting = signal(false);
  deleteError = signal('');

  private listSub?: Subscription;

  constructor(private http: HttpConnectService) { }

  ngOnInit(): void {
    this.http.getAllData<ServiceModel[]>(`Service/${localStorage.getItem('businessId')}`).subscribe({
      next: res => this.services.set(res ?? []),
      error: err => console.error(err)
    });
    this.getClauses();
  }

  ngOnDestroy(): void {
    this.listSub?.unsubscribe();
  }

  getClauses(): void {
    const query = this.serviceId != null ? `?serviceId=${this.serviceId}` : '';
    this.listSub?.unsubscribe();
    this.loading.set(true);
    this.message.set('');

    this.listSub = this.http.getAllData<FinancialClause[]>(`Financial/GetClauses${query}`).subscribe({
      next: res => {
        this.clauses.set(res ?? []);
        this.loading.set(false);
      },
      error: err => {
        this.clauses.set([]);
        this.message.set(apiErrorMessage(err, 'Error loading clauses'));
        this.loading.set(false);
      }
    });
  }

  serviceName(id: number | null): string {
    if (id == null) return '—';
    return this.services().find(s => s.service_id === id)?.description?.toString() ?? `#${id}`;
  }

  confirmDelete(clause: FinancialClause): void {
    this.selected.set(clause);
    this.deleteError.set('');
    this.showDeleteModal.set(true);
  }

  deleteClause(): void {
    const clause = this.selected();
    if (!clause || this.deleting()) return;

    this.deleting.set(true);
    this.http.deleteData(`Financial/DeleteClause/${clause.financialClauseId}`).subscribe({
      next: () => {
        this.deleting.set(false);
        this.showDeleteModal.set(false);
        this.getClauses();
      },
      error: err => {
        this.deleting.set(false);
        this.deleteError.set(apiErrorMessage(err, 'Error deleting clause'));
      }
    });
  }
}
