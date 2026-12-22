import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ModalModule } from '@coreui/angular';
import { InventoryModel } from '../../Models/InventoryModel';
import { PlatformPriceRow, platformPriceRows } from './platform-prices';

/** نافذة عرض سعر المنتج على كل منصة */
@Component({
  selector: 'app-platform-prices-modal',
  imports: [CommonModule, ModalModule],
  template: `
    <c-modal [visible]="visible" (visibleChange)="visibleChange.emit($event)" alignment="center">
      <c-modal-header>
        <div>
          <strong>Platform Prices</strong>
          <div class="small text-muted">{{ inventory?.item?.itemDescription || inventory?.item?.upc }}</div>
        </div>
      </c-modal-header>
      <c-modal-body>
        <ul class="list-group" *ngIf="rows.length; else empty">
          <li class="list-group-item d-flex justify-content-between" *ngFor="let row of rows">
            <span>{{ row.label }}</span>
            <strong class="text-success">{{ row.price | number:'1.2-2' }}$</strong>
          </li>
        </ul>
        <ng-template #empty>
          <p class="text-center text-muted my-3">No platform prices for this product yet.</p>
        </ng-template>
      </c-modal-body>
      <c-modal-footer>
        <button type="button" class="btn btn-secondary" (click)="visibleChange.emit(false)">Close</button>
      </c-modal-footer>
    </c-modal>
  `
})
export class PlatformPricesModalComponent {
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Input() inventory: InventoryModel | null = null;
  @Input() tariffs: any[] = [];

  get rows(): PlatformPriceRow[] {
    return platformPriceRows(this.inventory?.inventoryPlatformTarrifs, this.tariffs);
  }
}
