import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CardBodyComponent, CardComponent, CardHeaderComponent } from '@coreui/angular';
import { HttpConnectService } from '../../../Services/http-connect.service';

@Component({
  selector: 'app-show-sizes',
  templateUrl: './Show-sizes.html',
  imports: [CommonModule, FormsModule, RouterLink, CardComponent, CardHeaderComponent, CardBodyComponent]
})
export class ShowSizesComponent implements OnInit {

  Sizes: any[] = [];
  Categories: any[] = [];
  isLoading: boolean = false;
  message?: string;
  searchTerm: string = '';

  constructor(private http: HttpConnectService, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.getAllCategories();
    this.getAllSizes();
  }

  getAllSizes() {
    this.isLoading = true;
    this.http.getAllData('Size').subscribe(
      (res: any) => {
        this.Sizes = res ?? [];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        console.error(err);
        this.isLoading = false;
        this.message = 'Error loading data';
        this.cdr.detectChanges();
      }
    );
  }

  getAllCategories() {
    this.http.getAllData('Category').subscribe(
      (res: any) => {
        this.Categories = res ?? [];
        this.cdr.detectChanges();
      },
      (err) => console.error(err)
    );
  }

  // GET Size doesn't include the Category object, so resolve the name from the categories list
  getCategoryName(categoryId: number | null): string {
    if (categoryId == null) return '-';
    return this.Categories.find(c => c.category_id === categoryId)?.name ?? '-';
  }

  get filteredSizes(): any[] {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.Sizes;
    return this.Sizes.filter(s =>
      (s.description ?? '').toLowerCase().includes(term) ||
      this.getCategoryName(s.category_id).toLowerCase().includes(term)
    );
  }
}
