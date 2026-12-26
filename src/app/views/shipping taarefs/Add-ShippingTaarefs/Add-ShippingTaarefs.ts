import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subject, Subscription, of } from 'rxjs';
import { catchError, debounceTime, finalize, map, switchMap, tap } from 'rxjs/operators';

import {
  CardBodyComponent,
  CardComponent,
  CardHeaderComponent,
  ColComponent,
  RowComponent
} from '@coreui/angular';

import { HttpConnectService } from '../../../Services/http-connect.service';

/** Matches TaareffDto in the backend (POST api/ShippingTaaref) */
interface TaarefDto {
  platformId: number | null;
  tariffType: number | null;
  businessId: number;
  description: string;
  customerId: number | null;
  serviceId: number | null;
  currencyId: number | null;
  tarrif: number | null;
  isActive: boolean;
}

interface CustomerOption {
  globalCustomerId?: number | null;
  customerName: string;
  customerMobile?: string | null;
}

@Component({
  selector: 'app-add-edit-tariff',
  templateUrl: './Add-ShippingTaarefs.html',
  imports: [
    RowComponent,
    ColComponent,
    CardComponent,
    CardHeaderComponent,
    CardBodyComponent,
    CommonModule,
    FormsModule,
    RouterLink
  ]
})
export class AddEditTariffComponent implements OnInit {

  private readonly http = inject(HttpConnectService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly tariffTypes = { service: 1, product: 2 };

  private readonly businessId = Number(localStorage.getItem('businessId'));

  tariff: TaarefDto = {
    platformId: null,
    tariffType: null,
    businessId: this.businessId,
    description: '',
    customerId: null,
    serviceId: null,
    currencyId: null,
    tarrif: null,
    isActive: true
  };

  platforms: any[] = [];
  services: any[] = [];
  currencies: any[] = [];

  // Customer search
  customerSearch = '';
  customerOptions: CustomerOption[] = [];
  selectedCustomer: CustomerOption | null = null;
  customerLoading = false;
  customerMessage = '';
  private readonly customerSearch$ = new Subject<string>();
  private customerLookup?: Subscription;

  saving = false;
  message = '';

  get isServiceTariff(): boolean {
    return this.tariff.tariffType === this.tariffTypes.service;
  }

  ngOnInit(): void {
    if (!this.businessId) {
      this.message = 'No business selected';
      return;
    }

    this.loadList(`Platform/${this.businessId}`, 'platforms', list => this.platforms = list);
    this.loadList(`Service/${this.businessId}`, 'services', list => this.services = list);
    this.loadList('Currency', 'currencies', list => this.currencies = list);

    this.listenToCustomerSearch();
  }

  // ---------------- API calls with console logging ----------------

  private get<T>(url: string): Observable<T> {
    console.log(`[GET] ${url} - request`);
    return this.http.getAllData<T>(url).pipe(this.logResult<T>(`[GET] ${url}`));
  }

  private post(url: string, payload: unknown): Observable<any> {
    console.log(`[POST] ${url} - payload:`, payload);
    return this.http.posteData(url, payload).pipe(this.logResult<any>(`[POST] ${url}`));
  }

  private logResult<T>(label: string) {
    return tap<T>({
      next: res => console.log(`${label} - response:`, res),
      error: error => console.error(`${label} - error:`, error)
    });
  }

  private loadList(url: string, label: string, assign: (list: any[]) => void): void {
    this.get<any[]>(url)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          assign(res || []);
          this.cdr.markForCheck();
        },
        error: error => {
          console.error(`Failed to load ${label}:`, error);
          this.message = `Failed to load ${label}`;
          this.cdr.markForCheck();
        }
      });
  }

  // ---------------- Customer (optional) ----------------

  private listenToCustomerSearch(): void {
    this.customerSearch$.pipe(
      debounceTime(300),
      switchMap(term => term.length < 3 ? of(null) : this.searchCustomers(term)),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(list => {
      this.customerLoading = false;
      // null = nothing was searched, or the search failed
      this.customerOptions = list ?? [];
      if (list && list.length === 0) {
        this.customerMessage = 'No customers found';
      }
      this.cdr.markForCheck();
    });
  }

  private searchCustomers(term: string): Observable<CustomerOption[] | null> {
    // Mobile numbers are stored as 9647xx, not 07xx
    const query = /^0\d/.test(term) ? `964${term.substring(1)}` : term;

    return this.get<any>(
      `Customers/SearchAboutCustomers/${encodeURIComponent(query)}/${this.businessId}`
    ).pipe(
      map(res => (Array.isArray(res?.customers) ? res.customers : []) as CustomerOption[]),
      catchError(error => {
        console.error('Failed to search customers:', error);
        this.customerMessage = 'Failed to search customers';
        return of(null);
      })
    );
  }

  onCustomerSearch(value: string): void {
    const term = value.trim();
    this.customerLookup?.unsubscribe();
    this.selectedCustomer = null;
    this.tariff.customerId = null;
    this.customerOptions = [];
    this.customerMessage = '';
    this.customerLoading = term.length >= 3;
    this.customerSearch$.next(term);
  }

  selectCustomer(option: CustomerOption): void {
    this.customerOptions = [];
    this.customerMessage = '';
    this.customerSearch = option.customerName;

    if (option.globalCustomerId) {
      this.setCustomer(option);
      return;
    }

    // Search result came without an id, so get it from the customer details
    this.customerLoading = true;
    this.customerLookup = this.get<any>(
      `Customers/SearchAboutDetectedCustomer/${encodeURIComponent(option.customerName)}/${this.businessId}`
    ).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: res => {
        this.customerLoading = false;
        if (res?.customer?.globalCustomerId) {
          this.setCustomer(res.customer);
        } else {
          this.customerMessage = 'Customer details not found';
        }
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('Failed to load customer:', error);
        this.customerLoading = false;
        this.customerMessage = 'Failed to load customer';
        this.cdr.markForCheck();
      }
    });
  }

  private setCustomer(customer: CustomerOption): void {
    this.selectedCustomer = customer;
    this.tariff.customerId = customer.globalCustomerId ?? null;
  }

  clearCustomer(): void {
    this.customerSearch = '';
    this.onCustomerSearch('');
  }

  // ---------------- Save ----------------

  private validate(): string {
    const t = this.tariff;
    if (!this.businessId) return 'No business selected';
    if (!t.description.trim()) return 'Please enter a Description';
    if (t.platformId == null) return 'Please select a Platform';
    if (t.tariffType == null) return 'Please select Tariff Type';
    if (this.isServiceTariff && t.serviceId == null) return 'Please select a Service';
    if (t.currencyId == null) return 'Please select a Currency';
    if (t.tarrif == null || !Number.isFinite(t.tarrif) || t.tarrif < 0) return 'Please enter a valid Tariff';
    if (this.customerSearch.trim() && t.customerId == null) {
      return 'Please select a Customer from the list, or clear the field';
    }
    return '';
  }

  saveTariff(): void {
    if (this.saving) return;

    this.message = this.validate();
    if (this.message) return;

    const payload: TaarefDto = {
      ...this.tariff,
      description: this.tariff.description.trim(),
      // Service only applies to service tariffs
      serviceId: this.isServiceTariff ? this.tariff.serviceId : null
    };

    this.saving = true;

    this.post('ShippingTaaref', payload).pipe(
      finalize(() => {
        this.saving = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: () => this.router.navigate(['/Home/shipping-taaref']),
      error: error => {
        console.error(error);
        this.message = error?.error?.message || error?.error?.title || 'Failed to create tariff';
      }
    });
  }
}

// ==================== OLD LOGIC (TariffDetails based) ====================
// import { CommonModule } from '@angular/common';
// import { Component, OnInit } from '@angular/core';
// import { FormsModule } from '@angular/forms';
//
// import {
//   ActivatedRoute,
//   Router,
//   RouterLink,
//   RouterOutlet
// } from '@angular/router';
//
// import {
//   ButtonDirective,
//   CardBodyComponent,
//   CardComponent,
//   CardHeaderComponent,
//   ColComponent,
//   RowComponent
// } from '@coreui/angular';
//
// import { HttpConnectService } from '../../../Services/http-connect.service';
//
// interface TariffModel {
//   taarefId?: number;
//   platform_id: number | null;
//   tariffType: number | null;
//   isActive: boolean;
//   description?: string;
//   businessId: number | null;
//   customerId: number | null;
//   serviceId: number | null;
//   currencyId: number | null;
// }
//
// interface TariffDetailModel {
//   tariffDetailsId?: number;
//   taarefId?: number;
//   service_id: number | null;
//   shippingListId: number | null;
//   currencyId: number | null;
//   unitId: number | null;
//   price: number | null;
//   isActive: boolean;
// }
//
// @Component({
//   selector: 'app-add-edit-tariff',
//   templateUrl: './Add-ShippingTaarefs.html',
//   imports: [
//     RowComponent,
//     ColComponent,
//     CardComponent,
//     CardHeaderComponent,
//     CardBodyComponent,
//     CommonModule,
//     FormsModule,
//     RouterOutlet,
//     ButtonDirective,
//     RouterLink
//   ]
// })
// export class AddEditTariffComponent implements OnInit {
//
//   tariff: TariffModel = {
//     platform_id: null,
//     tariffType: null,
//     isActive: true,
//     description: '',
//     businessId: null,
//     customerId: null,
//     serviceId: null,
//     currencyId: null
//   };
//
//   // One detail only
//   detail: TariffDetailModel = this.createEmptyDetail();
//
//   platforms: any[] = [];
//   services: any[] = [];
//   shippingLists: any[] = [];
//   items: any[] = [];
//   currencies: any[] = [];
//   units: any[] = [];
//
//   loading = false;
//   loadingDetails = false;
//
//   message = '';
//
//   idForEdit?: number;
//
//   businessId?: number;
//
//   // 1 = Service, 2 = Product
//   readonly tariffTypes = {
//     service: 1,
//     product: 2
//   };
//
//   private readonly api = {
//     platforms: 'Platform',
//     services: 'Service',
//     shippingLists: `ShippingList`,
//     items: 'Item',
//     currencies: 'Currency',
//     units: 'Unit',
//     tariffs: `ShippingTaaref`,
//     tariffDetails: 'ShippingTaaref/AddTariffDetails',
//     loadTariffDetails: 'ShippingTaaref/GetTaarefDetails'
//   };
//
//   constructor(
//     private http: HttpConnectService,
//     private router: Router,
//     private route: ActivatedRoute
//   ) { }
//
//   ngOnInit(): void {
//
//     this.businessId = Number(localStorage.getItem('businessId'));
//     console.log(this.businessId)
//
//     this.loadPlatforms();
//     this.loadServices();
//     this.loadShippingLists();
//     this.loadItems();
//     this.loadCurrencies();
//     this.loadUnits();
//
//     const id = this.route.snapshot.queryParamMap.get('id');
//
//     if (id) {
//       this.idForEdit = Number(id);
//
//       this.loadTariff(this.idForEdit);
//       this.loadTariffDetails(this.idForEdit);
//     }
//   }
//
//   // Empty detail
//
//   createEmptyDetail(): TariffDetailModel {
//
//     return {
//       service_id: null,
//       shippingListId: null,
//       currencyId: null,
//       unitId: null,
//       price: null,
//       isActive: true
//     };
//   }
//
//   // Tariff type getters
//
//   get isServiceTariff(): boolean {
//
//     return this.tariff.tariffType === this.tariffTypes.service;
//
//   }
//
//   get isProductTariff(): boolean {
//
//     return this.tariff.tariffType === this.tariffTypes.product;
//
//   }
//
//   // Load dropdown data
//
//   loadPlatforms(): void {
//
//     this.http.getAllData<any[]>(
//       this.api.platforms + '/' + this.businessId
//     ).subscribe({
//
//       next: res => {
//         this.platforms = res || [];
//       },
//
//       error: error => {
//         console.error('Failed to load platforms:', error);
//       }
//
//     });
//
//   }
//
//   loadServices(): void {
//
//     this.http.getAllData<any[]>(
//       this.api.services + '/' + this.businessId
//     ).subscribe({
//
//       next: res => {
//         this.services = res || [];
//       },
//
//       error: error => {
//         console.error('Failed to load services:', error);
//       }
//
//     });
//
//   }
//
//   loadShippingLists(): void {
//     this.http.getAllData<any[]>(
//       `${this.api.shippingLists}/${this.businessId}`   // ← businessId صار موجود
//     ).subscribe({
//       next: res => {
//         console.log(res)
//         this.shippingLists = res || [];
//       },
//       error: error => {
//         console.error('Failed to load shipping lists:', error);
//       }
//     });
//   }
//
//   loadItems(): void {
//
//     this.http.getAllData<any[]>(
//       this.api.items + '/' + this.businessId
//     ).subscribe({
//
//       next: res => {
//         this.items = res || [];
//       },
//
//       error: error => {
//         console.error('Failed to load products:', error);
//       }
//
//     });
//
//   }
//
//   loadCurrencies(): void {
//
//     this.http.getAllData<any[]>(
//       this.api.currencies
//     ).subscribe({
//
//       next: res => {
//         this.currencies = res || [];
//       },
//
//       error: error => {
//         console.error('Failed to load currencies:', error);
//       }
//
//     });
//
//   }
//
//   loadUnits(): void {
//
//     this.http.getAllData<any[]>(
//       this.api.units
//     ).subscribe({
//
//       next: res => {
//         this.units = res || [];
//       },
//
//       error: error => {
//         console.error('Failed to load units:', error);
//       }
//
//     });
//
//   }
//
//   // Load main tariff for editing
//
//   loadTariff(id: number): void {
//
//     this.loading = true;
//
//     this.http.getAllData<any>(
//       `${this.api.tariffs}/${id}`
//     ).subscribe({
//
//       next: res => {
//
//         if (!res) {
//           this.message = 'Tariff not found';
//           this.loading = false;
//           return;
//         }
//
//         this.tariff = {
//           taarefId: res.taarefId ?? res.TaarefId,
//           platform_id:
//             res.platform_id ??
//             res.Platform_id ??
//             res.platformId ??
//             res.PlatformId ??
//             null,
//
//           tariffType:
//             res.tariffType ??
//             res.TariffType ??
//             null,
//
//           isActive:
//             res.isActive ??
//             res.IsActive ??
//             true,
//
//           description:
//             res.description ??
//             res.Description ??
//             '',
//           businessId:
//             res.business_id ??
//             res.BusinessId ??
//             null,
//           customerId:
//             res.globalCustomerId ??
//             res.CustomerId ??
//             null,
//           serviceId:
//             res.service_id ??
//             res.ServiceId ??
//             null,
//           currencyId:
//             res.currencyId ??
//             res.CurrencyId ??
//             null
//         };
//
//         this.loading = false;
//
//       },
//
//       error: error => {
//         console.error(error);
//         this.message = 'Failed to load tariff';
//         this.loading = false;
//
//       }
//
//     });
//
//   }
//
//   // Load the single tariff detail
//
//   loadTariffDetails(id: number): void {
//     this.loadingDetails = true;
//     this.http.getAllData<any>(
//       `${this.api.loadTariffDetails}/${id}`
//     ).subscribe({
//       next: res => {
//         // Backend currently returns FirstOrDefaultAsync,
//         // but also support an array response.
//         const item = Array.isArray(res)
//           ? res[0]
//           : res;
//
//         if (!item) {
//           this.detail = this.createEmptyDetail();
//           this.loadingDetails = false;
//           return;
//         }
//
//         this.detail = {
//
//           tariffDetailsId:
//             item.tariffDetailsId ??
//             item.TariffDetailsId,
//
//           taarefId:
//             item.taarefId ??
//             item.TaarefId,
//
//           service_id:
//             item.service_id ??
//             item.Service_id ??
//             null,
//
//           shippingListId:
//             item.shippingListId ??
//             item.ShippingListId ??
//             null,
//
//           currencyId:
//             item.currencyId ??
//             item.CurrencyId ??
//             null,
//
//           unitId:
//             item.unitId ??
//             item.UnitId ??
//             null,
//
//           price:
//             item.price ??
//             item.Price ??
//             null,
//
//           isActive:
//             item.isActive ??
//             item.IsActive ??
//             true
//
//         };
//
//         this.loadingDetails = false;
//
//       },
//
//       error: error => {
//
//         console.error(error);
//
//         this.message = 'Failed to load tariff detail';
//
//         this.loadingDetails = false;
//
//       }
//
//     });
//
//   }
//
//   // Validate the single detail
//
//   validateDetail(): boolean {
//
//     if (this.isServiceTariff) {
//       if (this.detail.service_id == null) {
//         this.message = 'Please select a Service';
//         return false;
//       }
//       if (this.detail.shippingListId == null) {
//         this.message = 'Please select a Shipping List';
//         return false;
//       }
//     }
//
//     if (this.isProductTariff) {
//       this.detail.service_id == 71
//     }
//
//     if (this.detail.currencyId == null) {
//       this.message = 'Please select a Currency';
//       return false;
//     }
//
//     if (this.detail.unitId == null) {
//
//       this.message = 'Please select a Unit';
//
//       return false;
//
//     }
//
//     if (
//       this.detail.price == null ||
//       !Number.isFinite(this.detail.price) ||
//       this.detail.price < 0
//     ) {
//
//       this.message = 'Please enter a valid Price';
//
//       return false;
//
//     }
//
//     return true;
//
//   }
//
//   // Prepare detail payload
//
//   createDetailPayload(tariffId: number): any {
//
//     return {
//
//       TaarefId: tariffId,
//
//       Service_id: this.isServiceTariff
//         ? this.detail.service_id
//         : null,
//
//       ShippingListId: this.isServiceTariff
//         ? this.detail.shippingListId
//         : null,
//
//       CurrencyId: this.detail.currencyId,
//
//       UnitId: this.detail.unitId,
//
//       Price: this.detail.price,
//
//       IsActive: this.detail.isActive
//
//     };
//
//   }
//
//   // Save tariff and its single detail
//
//   saveTariff(): void {
//
//     this.message = '';
//
//     if (this.loading || this.loadingDetails) {
//       return;
//     }
//
//     if (this.tariff.platform_id == null) {
//
//       this.message = 'Please select a Platform';
//
//       return;
//
//     }
//
//     if (this.tariff.tariffType == null) {
//
//       this.message = 'Please select Tariff Type';
//
//       return;
//
//     }
//
//     if (!this.validateDetail()) {
//       return;
//     }
//
//     this.loading = true;
//
//     const tariffPayload = {
//
//       PlatformId: this.tariff.platform_id,
//       businessId: this.businessId,
//       TariffType: this.tariff.tariffType,
//
//       IsActive: this.tariff.isActive
//
//     };
//
//     // Edit existing tariff
//     if (this.idForEdit) {
//
//       this.updateTariff(tariffPayload);
//
//       return;
//
//     }
//
//     // Create new tariff
//     this.createTariff(tariffPayload);
//
//   }
//
//   // Create main tariff first
//
//   createTariff(payload: any): void {
//
//     this.http.posteData(
//       this.api.tariffs,
//       payload
//     ).subscribe({
//
//       next: (res: any) => {
//
//         const tariffId =
//           res?.taarefId ??
//           res?.TaarefId ??
//           res?.id ??
//           res?.Id;
//
//         if (tariffId == null) {
//
//           this.loading = false;
//
//           this.message =
//             'Tariff was created but TaarefId was not returned';
//
//           return;
//
//         }
//
//         // After creating the main tariff,
//         // save its single detail directly.
//
//         this.saveTariffDetail(Number(tariffId));
//
//       },
//
//       error: error => {
//
//         console.error(error);
//
//         this.message =
//           error?.error?.message ||
//           'Failed to create tariff';
//
//         this.loading = false;
//
//       }
//
//     });
//
//   }
//
//   // Save exactly one detail
//
//   saveTariffDetail(tariffId: number): void {
//
//     const detailPayload = this.createDetailPayload(tariffId);
//
//     this.http.posteData(
//       this.api.tariffDetails,
//       detailPayload
//     ).subscribe({
//
//       next: (res) => {
//         console.log('Detail saved:', res);
//         this.loading = false;
//
//         this.router.navigate(['/Home/shipping-taaref']);
//
//       },
//
//       error: error => {
//
//         console.error(error);
//
//         this.message =
//           error?.error?.message ||
//           'Tariff was created, but saving its detail failed';
//
//         this.loading = false;
//
//       }
//
//     });
//
//   }
//
//   // Update existing main tariff
//   // This endpoint must exist in your backend.
//
//   updateTariff(payload: any): void {
//
//     this.http.putData(
//       `${this.api.tariffs}/${this.idForEdit}`,
//       payload
//     ).subscribe({
//       next: () => {
//         this.loading = false;
//         this.router.navigate(['/Home/shipping-taaref']);
//       },
//       error: error => {
//         console.error(error);
//         this.message =
//           error?.error?.message ||
//           'Failed to update tariff';
//         this.loading = false;
//       }
//     });
//   }
// }
