import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BioRequiredFields, getBioRequiredFields, saveBioRequiredFields } from './bio-settings';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  // ===== قسم المنتجات =====
  private readonly productKeyStorageKey = 'product_key_type';
  productKeyType: 'UPC' | 'SKU' = 'UPC';

  // ===== حقول الـ BIO الإجبارية =====
  bioFields: BioRequiredFields = getBioRequiredFields();
  readonly bioFieldOptions: { key: keyof BioRequiredFields; label: string; desc: string }[] = [
    { key: 'size', label: 'Size', desc: 'المقاس' },
    { key: 'brand', label: 'Brand', desc: 'الماركة' },
    { key: 'platform', label: 'Platform', desc: 'المنصة' },
    { key: 'category', label: 'Category', desc: 'التصنيف' },
    { key: 'itemCondition', label: 'Item Condition', desc: 'حالة المنتج' },
    { key: 'itemTitle', label: 'Item Title', desc: 'عنوان المنتج' },
    { key: 'itemDescr', label: 'Item Description', desc: 'وصف المنتج' },
  ];

  // رسالة الحفظ لكل قسم (المفتاح = اسم القسم)
  savedMessages: { [section: string]: string } = {};

  ngOnInit(): void {
    // قراءة الإعدادات المحفوظة عند فتح الصفحة
    const savedKeyType = localStorage.getItem(this.productKeyStorageKey);
    if (savedKeyType === 'UPC' || savedKeyType === 'SKU') {
      this.productKeyType = savedKeyType;
    }
  }

  // حفظ إعدادات قسم المنتجات (نوع المفتاح + حقول الـ BIO)
  saveProductSettings(): void {
    localStorage.setItem(this.productKeyStorageKey, this.productKeyType);
    saveBioRequiredFields(this.bioFields);
    this.showSavedMessage('products');
  }

  // دالة مساعدة تعرض رسالة "تم الحفظ" للقسم المطلوب ثم تخفيها
  private showSavedMessage(section: string): void {
    this.savedMessages[section] = 'تم الحفظ بنجاح ✓';
    setTimeout(() => (this.savedMessages[section] = ''), 3000);
  }
}