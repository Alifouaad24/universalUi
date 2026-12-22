import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { IconSetService } from '@coreui/icons-angular';
import { cilPencil, cilTrash } from '@coreui/icons';
import { TransactionType } from '../../Models/FinancialModel';
import { AddEditFinancialBoxComponent } from './Add-Box/Add-Box';
import { AddEditFinancialClauseComponent } from './Add-Clause/Add-Clause';
import { FinancialHomeComponent } from './Financial-Home/Financial-Home';
import { routes } from './routes';
import { ShowFinancialBoxesComponent } from './Show-Boxes/Show-Boxes';
import { ShowFinancialClausesComponent } from './Show-Clauses/Show-Clauses';

describe('Financial views', () => {
  let http: HttpTestingController;

  const box = {
    financialBoxId: 9, financialClauseId: 1, clause: 'Rent', business_id: 77, globalOrderId: 5,
    unitId: 2, quantity: 3, amount: 30, currencyId: 1, transactionType: 2, details: 'note',
    createdAt: '2026-01-02T10:00:00', updatedAt: '2026-01-02T10:00:00'
  };

  function setup(id?: string): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } }
      ]
    });
    TestBed.inject(IconSetService).icons = { cilPencil, cilTrash };
    http = TestBed.inject(HttpTestingController);
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  }

  const request = (part: string) => http.expectOne(r => r.urlWithParams.includes(part));
  const text = (fixture: ComponentFixture<unknown>) => fixture.nativeElement.textContent as string;

  function flushBoxLookups(): void {
    request('Financial/GetClauses').flush([{ financialClauseId: 1, description: 'Rent', service_id: null }]);
    request('/Currency').flush([{ currencyId: 1, code: 'USD' }]);
    request('/Unit').flush([{ unit_id: 2, description: 'KG' }]);
  }

  beforeEach(() => {
    localStorage.setItem('businessId', '40');
    localStorage.removeItem('currentBusiness');
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('businessId');
  });

  it('links each home button to an existing page', () => {
    setup();
    const fixture = TestBed.createComponent(FinancialHomeComponent);
    fixture.detectChanges();
    const links: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('a'));
    expect(links.map(a => [a.textContent, a.getAttribute('href')])).toEqual([
      ['البنود المالية', '/Home/financial/clauses'],
      ['الصندوق', '/Home/financial/box']
    ]);
    const paths = routes[0].children!.map(r => r.path);
    expect(paths).toContain('clauses');
    expect(paths).toContain('box');
  });

  it('lists entries, nets totals per currency and sends the filters', async () => {
    setup();
    const fixture = TestBed.createComponent(ShowFinancialBoxesComponent);
    fixture.detectChanges();
    request('/Currency').flush([{ currencyId: 1, code: 'USD' }]);
    request('Financial/GetBoxes/40').flush({
      entries: [box],
      totals: [
        { currencyId: 1, transactionType: 2, total: 30 },
        { currencyId: 1, transactionType: 1, total: 12 }
      ]
    });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(text(fixture)).toContain('Rent');
    expect(text(fixture)).toContain('18.00');

    fixture.componentInstance.globalOrderId = 5;
    fixture.componentInstance.from = '2026-01-01';
    fixture.componentInstance.getBoxes();
    request('GetBoxes/40?globalOrderId=5&from=2026-01-01').flush({ entries: [], totals: [] });
    fixture.detectChanges();
    expect(text(fixture)).toContain('No entries found');
  });

  it('adds an entry with unit price and lets the server compute the amount', async () => {
    setup();
    const fixture = TestBed.createComponent(AddEditFinancialBoxComponent);
    fixture.detectChanges();
    flushBoxLookups();
    const c = fixture.componentInstance;

    c.save();
    expect(c.message()).toBe('Please select a clause');

    c.clauseId.set(1);
    c.currencyId.set(1);
    c.unitId.set(2);
    c.unitPrice.set(4);
    c.save();
    expect(c.message()).toBe('Quantity is required with unit price');

    c.quantity.set(2.5);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#amount').value).toBe('10.00');

    c.save();
    const req = request('Financial/AddBox');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      financialClauseId: 1, business_id: 40, globalOrderId: null, unitId: 2, quantity: 2.5,
      unitPrice: 4, amount: null, currencyId: 1, transactionType: TransactionType.Cost, details: null
    });
    req.flush('Order not found.', { status: 400, statusText: 'Bad Request' });
    expect(c.message()).toBe('Order not found.');
    expect(c.saving()).toBeFalse();
  });

  it('edits an entry without moving it to another business', async () => {
    setup('9');
    const fixture = TestBed.createComponent(AddEditFinancialBoxComponent);
    fixture.detectChanges();
    flushBoxLookups();
    request('Financial/GetBox/9').flush(box);
    fixture.detectChanges();
    await fixture.whenStable();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#unit');
    expect(select.selectedOptions[0].textContent).toBe('KG');

    fixture.componentInstance.save();
    const req = request('Financial/EditBox/9');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.business_id).toBe(77);
    expect(req.request.body.amount).toBe(30);
    req.flush(null);
  });

  it('filters clauses by service and shows why a delete was refused', async () => {
    setup();
    const fixture = TestBed.createComponent(ShowFinancialClausesComponent);
    fixture.detectChanges();
    const clause = { financialClauseId: 1, description: 'Rent', service_id: 3 };
    request('/Service/40').flush([{ service_id: 3, description: 'Shipping' }]);
    request('Financial/GetClauses').flush([clause]);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('Shipping');

    const c = fixture.componentInstance;
    c.serviceId = 3;
    c.getClauses();
    request('GetClauses?serviceId=3').flush([clause]);

    c.confirmDelete(clause);
    c.deleteClause();
    const req = request('Financial/DeleteClause/1');
    expect(req.request.method).toBe('DELETE');
    req.flush('This clause is used in the financial box.', { status: 400, statusText: 'Bad Request' });
    expect(c.deleteError()).toBe('This clause is used in the financial box.');
    expect(c.showDeleteModal()).toBeTrue();
  });

  it('loads and saves a clause', async () => {
    setup('1');
    const fixture = TestBed.createComponent(AddEditFinancialClauseComponent);
    fixture.detectChanges();
    request('/Service/40').flush([]);
    request('Financial/GetClause/1').flush({ financialClauseId: 1, description: 'Rent', service_id: 3 });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#service').selectedOptions[0].textContent).toBe('#3');

    fixture.componentInstance.save();
    const req = request('Financial/EditClause/1');
    expect(req.request.body).toEqual({ description: 'Rent', service_id: 3 });
    req.flush(null);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/Home/financial/clauses']);
  });
});
