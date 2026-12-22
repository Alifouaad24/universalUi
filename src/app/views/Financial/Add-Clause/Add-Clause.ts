import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FinancialClause, FinancialClausePayload } from '../../../Models/FinancialModel';
import { ServiceModel } from '../../../Models/ServiceModel';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { apiErrorMessage } from '../api-error';

@Component({
  selector: 'app-add-edit-financial-clause',
  templateUrl: './Add-Clause.html',
  imports: [FormsModule, RouterLink]
})
export class AddEditFinancialClauseComponent implements OnInit {
  id: number | null = null;
  description = signal('');
  serviceId = signal<number | null>(null);

  services = signal<ServiceModel[]>([]);
  loading = signal(false);
  loadFailed = signal(false);
  saving = signal(false);
  message = signal('');

  constructor(private http: HttpConnectService, private router: Router, private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.http.getAllData<ServiceModel[]>(`Service/${localStorage.getItem('businessId')}`).subscribe({
      next: res => this.services.set(res ?? []),
      error: err => {
        console.error(err);
        this.message.set('Error loading services');
      }
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.id = Number(id);
      this.getClause(this.id);
    }
  }

  private getClause(id: number): void {
    this.loading.set(true);
    this.http.getAllData<FinancialClause>(`Financial/GetClause/${id}`).subscribe({
      next: clause => {
        this.description.set(clause.description);
        this.serviceId.set(clause.service_id);
        this.loading.set(false);
      },
      error: err => {
        this.message.set(apiErrorMessage(err, 'Error loading clause'));
        this.loadFailed.set(true);
        this.loading.set(false);
      }
    });
  }

  /** Keeps the saved service selectable even when it is not in the business's service list. */
  serviceMissing(): boolean {
    const id = this.serviceId();
    return id != null && !this.services().some(s => s.service_id === id);
  }

  save(): void {
    if (this.saving()) return;

    const description = this.description().trim();
    if (!description) {
      this.message.set('Please enter a description');
      return;
    }

    const payload: FinancialClausePayload = { description, service_id: this.serviceId() };
    const request = this.id != null
      ? this.http.putData(`Financial/EditClause/${this.id}`, payload)
      : this.http.posteData('Financial/AddClause', payload);

    this.message.set('');
    this.saving.set(true);
    request.subscribe({
      next: () => this.router.navigate(['/Home/financial/clauses']),
      error: err => {
        this.message.set(apiErrorMessage(err, 'Error saving clause'));
        this.saving.set(false);
      }
    });
  }
}
