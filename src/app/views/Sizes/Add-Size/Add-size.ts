import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CardBodyComponent, CardComponent, CardHeaderComponent } from '@coreui/angular';
import { HttpConnectService } from '../../../Services/http-connect.service';

@Component({
  selector: 'app-add-size',
  templateUrl: './Add-size.html',
  imports: [CommonModule, FormsModule, RouterLink, CardComponent, CardHeaderComponent, CardBodyComponent]
})
export class AddSizeComponent implements OnInit {
  description: string = '';
  selectedCategoryId: number | null = null;
  Categories: any[] = [];
  loading: boolean = false;
  message: string = '';

  constructor(private http: HttpConnectService, private router: Router, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.getAllCategories();
  }

  getAllCategories() {
    this.http.getAllData('Category').subscribe(
      (res: any) => {
        this.Categories = res ?? [];
        this.cdr.detectChanges();
      },
      (err) => {
        console.error(err);
        this.message = 'Error loading categories';
        this.cdr.detectChanges();
      }
    );
  }

  addSize() {
    const size = this.description.trim();
    if (!size) {
      this.message = 'Please enter size';
      return;
    }
    if (this.selectedCategoryId == null) {
      this.message = 'Please choose category';
      return;
    }

    this.loading = true;
    this.message = '';

    // The API takes size and categoryId as query parameters (not a JSON body)
    const params = new URLSearchParams({
      size,
      categoryId: this.selectedCategoryId.toString()
    });

    this.http.posteData(`Size?${params}`, null).subscribe(
      (res) => {
        this.loading = false;
        this.router.navigate(['Home/sizes']);
        console.log('Size added successfully');
        console.log(`Size: ${size}, Category ID: ${this.selectedCategoryId}`);
        console.log(res);
      },
      (error) => {
        console.error(error);
        this.loading = false;
        this.message = 'An error occurred while adding the size';
        this.cdr.detectChanges();
      }
    );
  }
}
