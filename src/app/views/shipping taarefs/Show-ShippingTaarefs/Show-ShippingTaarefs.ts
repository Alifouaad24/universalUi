import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';

import { HttpConnectService } from '../../../Services/http-connect.service';

/** Taaref row as returned by GET api/ShippingTaaref/GetAllTaarefs/{businessId} */
interface TaarefRow {
  taarefId: number;
  description?: string | null;
  tariffType?: number | null;
  tarrif?: number | null;
  globalCustomerId?: number | null;
  platform?: { description?: string | null } | null;
  service?: { description?: string | null } | null;
  currency?: { code?: string | null } | null;
  globalCustomer?: { customerName?: string | null } | null;
}

@Component({
  selector: 'app-show-tariffs',
  templateUrl: './Show-ShippingTaarefs.html',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ]
})
export class ShowTariffsComponent implements OnInit {

  private readonly http = inject(HttpConnectService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly businessId = Number(localStorage.getItem('businessId'));

  tariffs: TaarefRow[] = [];
  searchTerm = '';
  isLoading = false;
  message = '';

  ngOnInit(): void {
    this.getAllTariffs();
  }

  get filteredTariffs(): TaarefRow[] {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.tariffs;

    return this.tariffs.filter(t =>
      [
        t.description,
        t.platform?.description,
        t.service?.description,
        t.currency?.code,
        this.typeName(t),
        this.customerName(t)
      ].some(value => value?.toLowerCase().includes(term))
    );
  }

  getAllTariffs(): void {
    if (!this.businessId) {
      this.message = 'No business selected';
      return;
    }

    const url = `ShippingTaaref/GetAllTaarefs/${this.businessId}`;
    this.isLoading = true;
    this.message = '';

    console.log(`[GET] ${url} - request`);
    this.http.getAllData<TaarefRow[]>(url).pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: res => {
        console.log(`[GET] ${url} - response:`, res);
        this.tariffs = Array.isArray(res) ? res : [];
      },
      error: error => {
        console.error(`[GET] ${url} - error:`, error);
        this.message = 'Error loading tariffs';
      }
    });
  }

  typeName(tariff: TaarefRow): string {
    if (tariff.tariffType === 1) return 'Service';
    if (tariff.tariffType === 2) return 'Product';
    return '-';
  }

  // GetAllTaarefs does not Include GlobalCustomer yet, so fall back to the id
  customerName(tariff: TaarefRow): string {
    return tariff.globalCustomer?.customerName
      || (tariff.globalCustomerId ? `#${tariff.globalCustomerId}` : '-');
  }
}

// ==================== OLD LOGIC (TariffDetails based) ====================
// import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { RouterLink } from '@angular/router';
// import { HttpConnectService } from '../../../Services/http-connect.service';
// import { forkJoin, of } from 'rxjs';
// import { catchError } from 'rxjs/operators';
//
// @Component({
//   selector: 'app-show-tariffs',
//   templateUrl: './Show-ShippingTaarefs.html',
//   standalone: true,
//   imports: [
//     CommonModule,
//     RouterLink
//   ]
// })
// export class ShowTariffsComponent implements OnInit {
//
//   tariffs: any[] = [];
//   isLoading = false;
//   message = '';
//   businessId?: number;
//   constructor(
//     private http: HttpConnectService,
//     private cdr: ChangeDetectorRef
//   ) { }
//
//   ngOnInit(): void {
//     this.businessId = Number(localStorage.getItem('businessId'));
//     this.getAllTariffs();
//   }
//
//   getAllTariffs(): void {
//     this.isLoading = true;
//     this.message = '';
//
//     this.http.getAllData(`ShippingTaaref/GetAllTaarefs/${this.businessId}`).subscribe({
//       next: (res: any) => {
//         console.log(res)
//         const tariffList = Array.isArray(res) ? res : [];
//
//         if (tariffList.length === 0) {
//           this.tariffs = [];
//           this.isLoading = false;
//           this.cdr.detectChanges();
//           return;
//         }
//         this.cdr.detectChanges();
//         const requests = tariffList.map((tariff: any) => {
//
//           const tariffId = tariff.taarefId ?? tariff.TaarefId;
//
//           return this.http
//             .getAllData(`ShippingTaaref/GetTaarefDetails/${tariffId}`)
//             .pipe(
//               catchError(err => {
//                 console.error(
//                   `Error loading details for tariff ${tariffId}`,
//                   err
//                 );
//                 return of(null);
//               })
//             );
//         });
//         this.cdr.detectChanges();
//         forkJoin(requests).subscribe({
//
//           next: (detailsList: any[]) => {
//
//             this.tariffs = tariffList.map((tariff: any, index: number) => {
//
//               const detail = detailsList[index];
//
//               return {
//                 ...tariff,
//
//                 // Backend returns one object, not an array
//                 details: detail ? [detail] : []
//               };
//
//             });
//
//             this.isLoading = false;
//             this.cdr.detectChanges();
//
//             console.log('Loaded tariffs:', this.tariffs);
//           },
//
//           error: err => {
//             console.error(err);
//             this.message = 'Error loading tariff details';
//             this.isLoading = false;
//             this.cdr.detectChanges();
//           }
//
//         });
//
//       },
//
//       error: err => {
//         console.error(err);
//         this.message = 'Error loading tariffs';
//         this.isLoading = false;
//         this.cdr.detectChanges();
//       }
//     });
//   }
//
//   getDetailType(detail: any): string {
//     if (detail.service_id) {
//       return 'Service';
//     }
//
//     if (detail.itemId) {
//       return 'Product';
//     }
//
//     return '-';
//   }
//
//   getDetailName(detail: any): string {
//     return detail.service.description || detail.itemName || '-';
//   }
//
// }
