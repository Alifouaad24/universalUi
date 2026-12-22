import { BioRequiredFields, getBioRequiredFields } from '../../settings/bio-settings';
import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';

import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
  ButtonDirective,
  ButtonGroupComponent,
  ButtonToolbarComponent,
  CardBodyComponent,
  CardComponent,
  CardHeaderComponent,
  ColComponent,
  DropdownComponent,

  DropdownDividerDirective,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
  FormCheckLabelDirective,
  FormControlDirective,
  InputGroupComponent,
  InputGroupTextDirective,
  ModalModule,
  RowComponent,
  ProgressComponent,

  ToastBodyComponent,
  ToastComponent,
  ToasterComponent,
  ToastHeaderComponent,
  ButtonModule
} from '@coreui/angular';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { BusinessType } from '../../../Models/Business/BusinessType';
import { CommonModule } from '@angular/common';
import { IconModule } from '@coreui/icons-angular';
import { Country } from '../../../Models/CountryModel';
import { ServiceModel } from '../../../Models/ServiceModel';
import { InventoryModel } from '../../../Models/InventoryModel';
import { ImageCroppedEvent, ImageCropperComponent } from 'ngx-image-cropper';
import { AppConstants } from '../../../shared/constant';
import { StorageService } from '../../../core/Services/StorageService';
import { BusinessModel } from '../../../Models/Business/BusinessModel';
import { PlatformPricesModalComponent } from '../../../shared/platform-prices/platform-prices-modal.component';

@Component({
  selector: 'app-button-groups',
  templateUrl: './Show-inventory.html',
  imports: [RowComponent, ColComponent, CardComponent, IconModule, ModalModule,
    CardHeaderComponent, CardBodyComponent, ButtonGroupComponent,
    ButtonDirective, ReactiveFormsModule,
    FormCheckLabelDirective, ButtonToolbarComponent,
    InputGroupComponent, InputGroupTextDirective, RouterLink, RouterOutlet,
    FormControlDirective, DropdownComponent, FormsModule, CommonModule,
    DropdownToggleDirective, DropdownMenuDirective,
    DropdownItemDirective, DropdownDividerDirective,
    ButtonDirective, ImageCropperComponent,
    ProgressComponent,
    ToasterComponent, ButtonModule,
    ToastComponent,
    ToastHeaderComponent,

    ToastBodyComponent, PlatformPricesModalComponent]
})
export class ShowInventoryComponent implements OnInit {

  inventory: InventoryModel[] = [];
  message?: string
  selectedSource: string = 'homeDepot';
  isLoading: boolean = false;
  showScrapeModal: boolean = false;
  platformsScraps: any[] = [];
  showScrapeDutyModal: boolean = false;
  selectedType?: InventoryModel;
  ImagesUrlsFromScrape: string[] = [];
  ///// for toastr ////////
  position = 'top-end';
  toastVisible = signal(false);
  toastMessage = signal('');
  percentage = signal(0);
  autoHideToast = signal(true);
  businessId?: number;
  currentBusiness?: BusinessModel;
  showScrapDetailsBool = false;
  selectedPlatform: any = null;
  sourceCode: string = '';
  priceFromScrape: string = '';
  productNameFromScrape: string = '';
  SizeId: number | null = null;
  CategoryId: number | null = null;
  Categories?: any[]
  Sizes?: any[]
  notFound: boolean = false;
  notFoundMsg: string = 'Item not found. You can try to scrape it or set it as not found.';
  tempInventory: InventoryModel[] = [];
  skuToScrapeByAinAlfhd: string = '';
  Msg: string = 'No results found for the provided SKU.';
  showMsg: boolean = false;
  SKUFOREDIT: string = '';
  UPCFOREDIT: string = '';
  isLoadingScrape = false;
  CategoryIdForScrape?: number;
  defaultBusinessLogo = AppConstants.DEFAULT_BUSINESS_LOGO;
  height: string = ''
  width: string = ''
  length: string = ''
  desc?: string
  Model?: string
  Internet?: string
  Brand?: string
  Dimention?: string
  SKU?: string
  weight: string = ''
  DetailsModalVisible: boolean = false;
  currentBusinessName: string = 'Business';
  itemConditions?: any[]
  ItemConditionId: number | null = null;
  UPCFromScrape: string = '';
  isAuthInEbay: boolean = false;
  errorGetFromEbay = '';
  selectedFiles: File[] = [];
  loadingImages: boolean = false;
  selectedEbayType: string = 'UPC';
  QuantityItem: number = 0
  BrandToEdit: string | null = null
  basePrice?: number
  proccessedInInv: boolean = false
  isEditMode: boolean = false;
  selectedNewImages: any[] = []
  imagesModalVisible = false;
  selectedImages: any[] = [];
  selectedImageIndex = 0;
  isUpc = true

  constructor(private http: HttpConnectService, private cdr: ChangeDetectorRef, private route: ActivatedRoute, private router: Router,
    private storage: StorageService) { }

  ngOnInit(): void {
    this.isAuthInEbay = this.storage.getWithExpiry('ebayToken') != null ? true : false;
    this.isUpc = this.getProductKey(localStorage.getItem('product_key_type'))
    this.businessId = Number(localStorage.getItem('businessId'));
    this.currentBusiness = JSON.parse(localStorage.getItem('currentBusiness') || 'null');
    console.log('Current MY Business:', this.currentBusiness);
    this.currentBusinessName = this.currentBusiness?.business_name ?? 'Business';
    this.route.queryParamMap.subscribe((params) => {
      const filter = params.get('filtter');
      if (filter == 'Unprocessed') {
        this.getUnderProccessInventory()
        this.selectedDutyFilter = filter
      } else {
        this.getInventory()
      }
    });

    this.getCategories()
    this.getSizes()
    this.getPlatforms()
    this.getItemConditions()
    this.loadPlatformTariffs()
  }

  getItemConditions() {
    this.http.getAllData(`ItemCondition`).subscribe((res: any) => {
      console.log(res)
      this.itemConditions = res;
    })
  }

  getCategories() {
    this.http.getAllData(`Category/${this.businessId}`).subscribe((res: any) => {
      console.log('Category')
      console.log(res)
      this.Categories = res.map((item: any) => (item.category));
    })
  }

  // المفتاح الافتراضي بالإعدادات هو UPC — فقط 'SKU' يحوّله
  getProductKey(key: string | null): boolean {
    return key !== 'SKU';
  }

  getSizes() {
    this.http.getAllData('Size').subscribe((res: any) => {
      console.log(res)
      this.Sizes = res;
    })
  }

  getInventory() {
    this.isLoading = true;
    this.http.getAllData(`Inventory/GetAllInventory/${this.businessId}`).subscribe(
      (res: any) => {
        console.log(res);
        this.inventory = (res as any[]).map(item => new InventoryModel({
          inventory_id: item.inventory_id,
          item: item.item,
          platform: item.platform,
          folderImages: item.folderImages,
          size_id: item.size_id,
          platform_id: item.platform_id,
          category_id: item.category_id,
          size: item.size,
          sku: item.sku,
          sitePrice: item.sitePrice,
          inventoryPlatformTarrifs: item.inventoryPlatformTarrifs ?? [],
          ebayOfferID: item.ebayOfferID,
          qty: item.qtyPublished,
          publishedQty: item.qtyInInventory,
          status: item.status,
          category: item.category,
          ebayListingId: item.ebayListingId,
          notFound: item.notFound,
          Product_name: item.product_name,
          product_description: item.product_description,
          itemCondition: item.itemCondition,
          itemConditionId: item.itemConditionId,

          isProccessedInInventory: item.isProccessedInInventory,
          isPublishedOnMarketPlace: item.isPublishedOnMarketPlace
        }));

        this.tempInventory = [...this.inventory];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.message = 'Error loading data';
        this.cdr.detectChanges();
      }
    );
  }


  getUnderProccessInventory() {
    this.isLoading = true;
    this.http.getAllData(`Inventory/${this.businessId}`).subscribe(
      (res: any) => {
        console.log(res);
        this.inventory = (res as any[]).map(item => new InventoryModel({
          inventory_id: item.inventory_id,
          item: item.item,
          platform: item.platform,
          folderImages: item.folderImages,
          size_id: item.size_id,
          platform_id: item.platform_id,
          category_id: item.category_id,
          size: item.size,
          sku: item.sku,

          sitePrice: item.sitePrice,
          inventoryPlatformTarrifs: item.inventoryPlatformTarrifs ?? [],
          ebayOfferID: item.ebayOfferID,
          qty: item.qtyPublished,
          publishedQty: item.qtyInInventory,
          status: item.status,
          category: item.category,
          ebayListingId: item.ebayListingId,
          notFound: item.notFound,
          Product_name: item.product_name,
          product_description: item.product_description,
          itemCondition: item.itemCondition,
          itemConditionId: item.itemConditionId,
          isProccessedInInventory: item.isProccessedInInventory,
          isPublishedOnMarketPlace: item.isPublishedOnMarketPlace
        }));
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.message = 'Error loading data';
        this.cdr.detectChanges();
      }
    );
  }

  GetAllWhereReadyToPublish() {
    this.isLoading = true;
    this.http.getAllData(`Inventory/GetAllCompleted/${this.businessId}`).subscribe(
      (res: any) => {
        console.log(res);
        this.inventory = (res as any[]).map(item => new InventoryModel({
          inventory_id: item.inventory_id,
          item: item.item,
          platform: item.platform,
          folderImages: item.folderImages,
          size_id: item.size_id,
          platform_id: item.platform_id,
          category_id: item.category_id,
          size: item.size,
          sku: item.sku,
          sitePrice: item.sitePrice,
          inventoryPlatformTarrifs: item.inventoryPlatformTarrifs ?? [],
          ebayOfferID: item.ebayOfferID,
          qty: item.qtyPublished,
          publishedQty: item.qtyInInventory,
          status: item.status,
          itemConditionId: item.itemConditionId,
          category: item.category,
          ebayListingId: item.ebayListingId,
          notFound: item.notFound,
          Product_name: item.product_name,
          product_description: item.product_description,
          itemCondition: item.itemCondition,
          isProccessedInInventory: item.isProccessedInInventory,
          isPublishedOnMarketPlace: item.isPublishedOnMarketPlace
        }));

        this.tempInventory = [...this.inventory];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.message = 'Error loading data';
        this.cdr.detectChanges();
      }
    );
  }


  PlatformId: number | null = null;
  Platforms?: any[]
  getPlatforms() {
    this.http.getAllData(`Platform/${this.businessId}`).subscribe((res: any) => {
      console.log(res)
      this.Platforms = res;
      if (this.Platforms && this.Platforms.length > 0) {
        this.PlatformId = this.Platforms[0].platform_id;
      }
    })
  }
  platformToScrape?: string
  platform?: string;
  idItemForBindWithImages?: number;
  fullFkuToScrapeByAinAlfhd?: string;
  currentInventoryId?: number;
  fullUPCToScrapeByAinAlfhd?: string

  ShowScrape(itemId?: number, inventoryId?: number, platform?: string) {
    this.platformToScrape = platform
    console.log(platform);
    if (platform == 'SHEIN') {
      this.platform = platform;
      this.showMsg = false
      this.ImagesUrlsFromScrape = [];
      this.idItemForBindWithImages = itemId;
      this.fullFkuToScrapeByAinAlfhd = this.inventory.find(inv => inv.item?.itemId === itemId)?.item?.sku || 'no sku';
      this.skuToScrapeByAinAlfhd = this.inventory.find(inv => inv.item?.itemId === itemId)?.item?.sku || '';

      console.log('Selected Item ID for Scraping:', this.idItemForBindWithImages);
      console.log('Selected Inventory ID for Scraping:', inventoryId);
      this.currentInventoryId = inventoryId;
      this.showScrapeModal = true;
    } else if (platform == 'Home Depot' || 'Fergusonhome') {
      this.showScrapeDutyModal = true;
      this.showMsg = false
      this.currentInventoryId = inventoryId;
      this.ImagesUrlsFromScrape = [];
      this.idItemForBindWithImages = itemId;
      this.fullUPCToScrapeByAinAlfhd = this.inventory.find(inv => inv.item?.itemId === itemId)?.item?.upc ?? 'no upc';
      this.skuToScrapeByAinAlfhd = this.inventory.find(inv => inv.item?.itemId === itemId)?.item?.upc || 'no upc';
      console.log('Selected Item ID for Scraping:', this.idItemForBindWithImages);
      console.log('Selected Inventory ID for Scraping:', inventoryId);
    }


  }


  // onVisibleChange(visible: boolean) {
  //   this.showScrapeModal = false;
  //   this.idItemForBindWithImages = undefined;
  //   this.toastVisible.set(visible);
  //   if (!visible) this.percentage.set(0);
  // }
  onVisibleChange(visible: boolean) {
    this.toastVisible.set(visible);
    if (!visible) this.percentage.set(0);
  }

  onTimerChange(value: number) {
    this.percentage.set(value * 25);
  }

  getImagesFromScrape() {
    if (!this.sourceCode.trim()) {
      this.toastMessage.set('Please paste the source code to scrape.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;
    var formData = new FormData();
    var file = new File([this.sourceCode], 'sourceCode.html', { type: 'text/html' });
    formData.append('htmlFile', file);
    this.http.posteData(`Scraper/getImagesFromShein`, formData, true).subscribe(
      (res: any) => {
        this.sourceCode = '';
        this.ImagesUrlsFromScrape = res.images as string[];
        this.priceFromScrape = res.price;
        this.productNameFromScrape = res.name;
        console.log(this.ImagesUrlsFromScrape);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        if (err.status === 400) {
          this.toastMessage.set('change shein website currency to $ USD and try again.');
          console.error('Error scraping from Shein:', err.error);

        } else {
          this.toastMessage.set('Error scraping the source code. Please ensure it is valid HTML.');
        }
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }

  SaveImagesForItem() {
    if (!this.idItemForBindWithImages) {
      this.toastMessage.set('No item selected for binding images.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;

    const payLoad = {
      itemId: this.idItemForBindWithImages,
      ImagesUrls: this.ImagesUrlsFromScrape
    }

    console.log('Payload for binding images:', payLoad);
    this.http.posteData(`Item/BindImagesWithItem`, payLoad).subscribe(
      (res: any) => {
        this.isLoading = false;
        console.log('res: ', res);
        this.AddPriceAndTitle()
        this.toastMessage.set('Images successfully bound to the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error binding images to the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }

  AddPriceAndTitle() {
    if (!this.currentInventoryId) {
      this.toastMessage.set('No item selected for adding price and title.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;
    const payLoad = {
      Price: this.priceFromScrape,
      Title: this.productNameFromScrape,
      categoryId: this.CategoryIdForScrape,
    }

    console.log('Payload for adding price and title:', payLoad);
    this.http.putData(`Inventory/AddPriceTitleToInv/${this.currentInventoryId}`, payLoad).subscribe(
      (res: any) => {
        this.isLoading = false;
        console.log('res: ', res);
        this.getInventory()
        this.toastMessage.set('Price and title successfully added to the item.');
        this.toastVisible.set(true);
        this.priceFromScrape = '';
        this.productNameFromScrape = '';
        this.CategoryIdForScrape = undefined;
        this.showScrapeModal = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error adding price and title to the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }


  showFactoryImagesModal = false;
  factoryImages: string[] = [];



  ShowFactoryImages(itemId?: number) {
    const factoryImagesTemp = this.inventory.find(inv => inv.item?.itemId === itemId)?.item?.images || [];
    this.factoryImages = factoryImagesTemp.map((img: any) => img.imageUrl);
    console.log('Factory Images for Item ID', itemId, ':', this.factoryImages);
    this.showFactoryImagesModal = true;

  }

  removeImage(index: number) {
    this.ImagesUrlsFromScrape.splice(index, 1);
  }

  scrapeItemFromAinAlfhd() {
    this.showMsg = false;
    console.log('Scraping SKU from AinAlfhd:', this.skuToScrapeByAinAlfhd);
    this.isLoadingScrape = true;
    this.http.getAllData(`Item/getItemFromAinAlfhdDB/${this.skuToScrapeByAinAlfhd}`).subscribe(
      (res: any) => {
        this.isLoadingScrape = false;
        this.ImagesUrlsFromScrape = res as string[];
        console.log('Scraped Images from AinAlfhd:', this.ImagesUrlsFromScrape);
        if (this.ImagesUrlsFromScrape.length == 0) {
          this.showMsg = true
          this.Msg = 'No results found for the provided SKU.';
          this.cdr.detectChanges();
        }
        this.cdr.detectChanges();
      }, (error) => {
        this.isLoadingScrape = false;
        console.error('Error scraping from AinAlfhd:', error);
        this.showMsg = true
        this.Msg = 'Error scraping from AinAlfhd. Please try again later.';
        this.cdr.detectChanges();

      }
    );
  }

  removeImageFromDb(imageUrl: string) {
    this.isLoading = true;
    const imageName = imageUrl.substring(imageUrl.lastIndexOf('/') + 1);
    this.http.deleteData(`ItemImages/${imageName}`).subscribe(
      (res: any) => {
        this.isLoading = false;
        console.log('res: ', res);
        this.factoryImages = this.factoryImages.filter(url => url !== imageUrl);
        this.inventory = this.inventory.map(inv => {
          if (inv.item?.images) {
            inv.item.images = inv.item.images.filter((img: any) => img.imageUrl !== imageUrl);
          } return inv;
        });
        this.toastMessage.set('Image successfully removed from the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error removing image from the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }

  selectedFilter: string = 'All';
  filterInventory(event: any) {
    this.inventory = [...this.tempInventory];

    const filterValue = event.target.value;
    this.selectedFilter = filterValue;
    if (filterValue === 'Unprocessed') {
      this.inventory = this.inventory.filter(inv => !inv.item?.images || inv.item.images.length === 1 && !inv.notFound);
    } else if (filterValue === 'NotFound') {
      this.inventory = this.inventory.filter(inv => inv.notFound);
    }
    else {
      this.inventory = [];
      this.getInventory();
      this.cdr.detectChanges();
    }
  }
  selectedDutyFilter: string = 'All';

  private readonly bioLabels: Record<keyof BioRequiredFields, string> = {
    size: 'Size',
    brand: 'Brand',
    platform: 'Platform',
    category: 'Category',
    itemCondition: 'Condition',
    itemTitle: 'Title',
    itemDescr: 'Description',
  };

  private isEmpty(v: any): boolean {
    return v === null || v === undefined || v === 'null' ||
      (typeof v === 'string' && !v.trim());
  }

  // قيمة كل حقل بنافذة التعديل
  private editValue(field: keyof BioRequiredFields): any {
    switch (field) {
      case 'size': return this.SizeId;
      case 'brand': return this.BrandToEdit;
      case 'platform': return this.PlatformId;
      case 'category': return this.CategoryId;
      case 'itemCondition': return this.ItemConditionId;
      case 'itemTitle': return this.title;
      case 'itemDescr': return this.descriptionToEdit;
    }
  }

  // الحقل إجباري بالإعدادات + فاضي بالنافذة؟
  isRequiredMissing(field: keyof BioRequiredFields): boolean {
    return this.bioRequired[field] && this.isEmpty(this.editValue(field));
  }

  // كل الحقول الإجبارية الناقصة بالنافذة
  editMissingFields(): string[] {
    const missing = (Object.keys(this.bioLabels) as (keyof BioRequiredFields)[])
      .filter(f => this.isRequiredMissing(f))
      .map(f => this.bioLabels[f]);
    if (this.isProductKeyMissing()) missing.push(this.isUpc ? 'UPC' : 'SKU');
    return missing;
  }

  // مفتاح المنتج (UPC أو SKU حسب الإعدادات) فاضي بالنافذة؟
  isProductKeyMissing(): boolean {
    return this.isEmpty(this.isUpc ? this.UPCFOREDIT : this.SKUFOREDIT);
  }



  filterDutyInventory(filterValue: string) {
    this.selectedDutyFilter = filterValue;
    const all = [...this.tempInventory];

    switch (filterValue) {
      case 'NoUPC':
        // بدون UPC
        this.inventory = all.filter(inv => !inv.item?.upc?.trim());
        break;

      case 'NoScrape':
        // ما انعمله scrape (ما فيه صور)
        this.inventory = all.filter(inv => !inv.item?.isScraped);
        break;

      case 'NoBIO':
        // ناقصه معلومات (نفس شرط الـ BIO الأحمر)
        this.inventory = all.filter(inv => this.missingFields(inv).length > 0);
        break;

      case 'Completed':
        // مكتمل = زر الـ BIO أخضر (نفس شروط الإعدادات)
        this.inventory = all.filter(inv => this.missingFields(inv).length === 0);
        break;

      default: // All
        this.inventory = all;
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }

    this.cdr.detectChanges();
  }

  setInvItemNotFound() {
    if (!this.currentInventoryId) {
      this.toastMessage.set('No item selected to set as not found.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;
    this.http.putData(`Inventory/${this.currentInventoryId}`, {}).subscribe(
      (res: any) => {
        this.isLoading = false;
        this.toastMessage.set('Item successfully set as not found.');
        this.toastVisible.set(true);
        this.inventory.map(inv => {
          if (inv.inventory_id === this.currentInventoryId) {
            inv.notFound = true;
          } return inv;
        });
        this.currentInventoryId = undefined;
        this.showScrapeModal = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error setting item as not found.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }

  title: string = '';
  descriptionToEdit: string = '';
  currentItemId?: number

  // الحقول الإجبارية حسب صفحة الإعدادات (size / brand / platform / category / condition)
  bioRequired: BioRequiredFields = getBioRequiredFields();

  missingFields(type: any): string[] {
    const req = this.bioRequired;
    const m: string[] = [];
    // دائمًا إجبارية
    if (req.itemTitle && !type.item?.itemDescription?.trim()) m.push('Title');
    if (req.itemDescr && (!type.item?.itemDetails?.trim() || type.item?.itemDetails?.trim() === ';')) m.push('Description');
    if (type.item?.basePrice == null) m.push('Item Price');
    // إجبارية فقط إذا كانت مفعّلة بالإعدادات
    if (req.category && !type.item?.categoryId) m.push('Category');
    if (req.itemCondition && type.itemCondition?.itemConditionId == null && type.itemConditionId == null) m.push('Condition');
    if (req.brand && type.item?.carBrandId == null) m.push('Brand');
    if (req.size && type.size_id == null) m.push('Size');
    if (req.platform && type.item?.platformId == null) m.push('Platform');
    return m;
  }

  ShowEditModal(itemId?: number, inventoryId?: number, categoryId?: number,
    sizeId?: number, sku?: string,
    upc?: string, platformId?: number,
    title?: string, description?: string, qty?: number,
    brand?: string, isproccessed?: boolean,
    conditionId?: number, basePrice?: number) {
    this.bioRequired = getBioRequiredFields();
    this.isUpc = this.getProductKey(localStorage.getItem('product_key_type'));
    this.currentInventoryId = inventoryId;
    this.currentItemId = itemId
    this.SizeId = sizeId || null;
    this.CategoryId = categoryId || null;
    this.PlatformId = platformId || null;
    this.SKUFOREDIT = sku || '';
    this.basePrice = basePrice || 0
    this.QuantityItem = qty || 0
    this.UPCFOREDIT = upc || '';
    this.savedPlatformPrices = {};
    for (const p of this.inventory.find(inv => inv.inventory_id === inventoryId)?.inventoryPlatformTarrifs ?? []) {
      if (p.taarefId != null && p.price != null) this.savedPlatformPrices[p.taarefId] = p.price;
    }
    this.ItemConditionId = conditionId || null;
    this.BrandToEdit = brand || null;
    this.proccessedInInv = isproccessed || false
    this.title = title || ''
    this.descriptionToEdit = description || ''
    this.showEditModal = true;
    console.log(this.CategoryId)
  }


  showEditModal = false;
  EditInventoryItem() {
    if (!this.currentInventoryId) {

      this.toastMessage.set('No inventory item selected for editing.');
      this.toastVisible.set(true);
      return;
    }

    const missing = this.editMissingFields();
if (missing.length) {
  this.toastMessage.set('Required fields missing: ' + missing.join(', '));
  this.toastVisible.set(true);
  return;
}

    this.isLoading = true;
    const payload = {
      categoryId: this.CategoryId != null ? Number(this.CategoryId) : null,
      sizeId: this.SizeId,
      sKU: this.SKUFOREDIT,
      upc: this.UPCFOREDIT,
      platformId: this.PlatformId,
      itemConditionId: this.ItemConditionId != null ? Number(this.ItemConditionId) : null,
      title: this.title,
      itemPrice: this.basePrice,
      warehousePrice: null, // السعر صار لكل منصة (AddPriceTarrif)
      Description: this.descriptionToEdit,
      qty: Number(this.QuantityItem),
      details: this.title,
      isProccessedInInventory: this.proccessedInInv,
      brand: this.BrandToEdit
    };
    console.log('Payload for editing inventory item:', payload);
    this.http.putData(`Inventory/${this.currentInventoryId}`, payload).subscribe(
      (res: any) => {
        this.isLoading = false;
        this.toastMessage.set('Inventory item successfully updated.');
        this.toastVisible.set(true);
        this.showEditModal = false;
        this.CategoryId = null;
        this.SizeId = null;
        this.SKUFOREDIT = '';
        this.getInventory();
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error updating inventory item.');
        this.toastVisible.set(true);
        console.log(err)
        this.cdr.detectChanges();
      }
    );
  }
  ///// Price per platform /////
  showPriceModal = false;
  platformTariffs: any[] = [];
  loadingTariffs = false;
  savingPrice = false;
  priceTariffId: number | null = null;
  platformPrice: number | null = null;
  // أسعار المنتج المفتوح بنافذة التعديل (taarefId -> price)
  savedPlatformPrices: Record<number, number> = {};

  // نافذة السعر تحل محل نافذة التعديل ثم ترجع لها عند الإغلاق
  openPriceModal() {
    this.priceTariffId = null;
    this.platformPrice = null;
    this.showEditModal = false;
    this.showPriceModal = true;
    this.loadPlatformTariffs();
  }

  onPriceModalVisibleChange(visible: boolean) {
    if (visible || !this.showPriceModal) return;
    setTimeout(() => this.closePriceModal());
  }

  closePriceModal() {
    if (!this.showPriceModal) return;
    this.showPriceModal = false;
    this.showEditModal = true;
    this.cdr.detectChanges();
  }

  private loadPlatformTariffs() {
    this.loadingTariffs = true;
    this.http.getAllData<any[]>(`ShippingTaaref/GetAllTaarefs/${this.businessId}`).subscribe({
      next: (res) => {
        console.log('Platform tariffs:', res);
        this.platformTariffs = (Array.isArray(res) ? res : []).filter(t => t.platform);
        this.loadingTariffs = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.loadingTariffs = false;
        this.showToast('Error loading platforms.');
      }
    });
  }

  // اسم المنصة، مع وصف التعرفة إذا كان للمنصة أكثر من تعرفة
  tariffLabel(tariff: any): string {
    const name = tariff.platform.description;
    const shared = this.platformTariffs.filter(t => t.platform.platform_id === tariff.platform.platform_id).length > 1;
    return shared ? `${name} - ${tariff.description || '#' + tariff.taarefId}` : name;
  }

  onPriceTariffChange() {
    this.platformPrice = this.priceTariffId == null ? null : this.savedPlatformPrices[this.priceTariffId] ?? null;
  }

  pricedTariffs(): any[] {
    return this.platformTariffs.filter(t => this.savedPlatformPrices[t.taarefId] != null);
  }

  canSavePrice(): boolean {
    return !this.savingPrice && this.priceTariffId != null && this.platformPrice != null && this.platformPrice >= 0;
  }

  savePlatformPrice() {
    if (!this.canSavePrice()) return;

    const inventoryId = this.currentInventoryId;
    const taarefId = this.priceTariffId!;
    const price = Number(this.platformPrice);
    this.savingPrice = true;

    this.http.posteData('Inventory/AddPriceTarrif', {
      inventory_id: inventoryId,
      taarefId,
      price
    }).subscribe({
      next: (res: any) => {
        this.savingPrice = false;
        if (inventoryId === this.currentInventoryId) this.savedPlatformPrices[taarefId] = price;
        this.updateLocalPrice(inventoryId, taarefId, price, res?.inventoryPlatformTarrifId);
        this.showToast('Platform price saved.');
      },
      error: (err) => {
        console.error(err);
        this.savingPrice = false;
        this.showToast('Error saving platform price.');
      }
    });
  }

  // نحدّث المنتج بالقائمة حتى يظهر السعر الجديد بدون إعادة تحميل
  private updateLocalPrice(inventoryId: number | undefined, taarefId: number, price: number, id?: number) {
    const inv = this.inventory.find(i => i.inventory_id === inventoryId);
    if (!inv) return;
    inv.inventoryPlatformTarrifs = [
      ...(inv.inventoryPlatformTarrifs ?? []).filter(p => p.taarefId !== taarefId),
      { inventoryPlatformTarrifId: id, taarefId, price }
    ];
  }

  // نافذة عرض أسعار المنصات
  showPlatformPrices = false;
  pricesInventory: InventoryModel | null = null;

  openPlatformPrices(inv: InventoryModel) {
    this.pricesInventory = inv;
    this.showPlatformPrices = true;
  }

  private showToast(message: string) {
    this.toastMessage.set(message);
    this.toastVisible.set(true);
    this.cdr.detectChanges();
  }

  imagesForCurrentAlbum: string = '';
  editingImage: any = null;
  savingEditedImage = false;

  showAlbumImages() {
    const albumImages = this.inventory.find(inv => inv.item?.itemId === this.idItemForBindWithImages)?.item?.images || [];
    this.imagesForCurrentAlbum = albumImages[0]?.imageUrl || '';
    this.editingImage = albumImages[0] ?? null;
    this.openModal(this.imagesForCurrentAlbum);
  }
  modalVisible: boolean = false;
  closeModal() {
    this.modalVisible = false;
  }

  zoom = 1;
  offsetX = 0;
  offsetY = 0;
  translateH = 0;
  translateV = 0;
  isDragging = false;
  startX = 0;
  startY = 0;
  currentImageBase64: string = '';
  croppedImage: string | null = null;
  rotation = 0;

  openModal(url: string) {
    if (!url) return;
    this.zoom = 1;
    this.rotation = 0;
    this.translateH = 0;
    this.translateV = 0;
    this.updateTransform();

    this.convertImageToBase64(url).then(base64 => {
      this.currentImageBase64 = base64;
      this.croppedImage = base64;
      this.modalVisible = true;
      setTimeout(() => this.cdr.detectChanges(), 0);
    });
  }

  convertImageToBase64(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) reject('Cannot get canvas context');
        ctx!.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = err => reject(err);
      img.src = url;
    });
  }

  transform = {
    scale: this.zoom,
    translateH: this.translateH,
    translateV: this.translateV
  };


  updateTransform() {
    this.transform = {
      scale: this.zoom,
      translateH: this.translateH,
      translateV: this.translateV
    };
  }


  onMouseDown(event: MouseEvent) {
    this.isDragging = true;
    this.startX = event.clientX;
    this.startY = event.clientY;
  }

  onMouseMove(event: MouseEvent) {
    if (!this.isDragging) return;

    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;

    this.translateH += dx;
    this.translateV += dy;

    this.startX = event.clientX;
    this.startY = event.clientY;

    this.updateTransform();
  }

  onMouseUp() {
    this.isDragging = false;
  }

  zoomIn() {
    this.zoom += 0.1;

    this.updateTransform();
  }

  zoomOut() {
    if (this.zoom == 1) return;
    this.zoom = Math.max(0.1, this.zoom - 0.1);
    this.updateTransform();
  }

  onImageCropped(event: ImageCroppedEvent) {
    if (event.base64) {
      this.croppedImage = event.base64;
    } else if (event.blob) {
      const reader = new FileReader();
      reader.onload = () => {
        this.croppedImage = reader.result as string;
      };
      reader.readAsDataURL(event.blob);
    }
  }

  rotateImage() {
    console.log('rotate');
    this.rotation = (this.rotation + 1) % 4;
  }

  getFromEbay() {
    if (!this.sourceCode.trim()) {
      this.toastMessage.set('Please paste the source code to scrape.');
      this.toastVisible.set(true);
      console.log('Source code is empty. Cannot scrape from eBay.');
      this.cdr.detectChanges();
      return;
    }
    const token = this.storage.getWithExpiry('ebayToken') //localStorage.getItem('tokenId');
    if (!token) {
      this.isAuthInEbay = false;
      //this.toastr.error("يجب تسجيل الدخول إلى eBay أولاً");
      this.toastMessage.set('You must log in to eBay first');
      this.toastVisible.set(true);
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.http.getAllData(`Ebay/search-ebay-product/${token}/${this.sourceCode}`).subscribe(
      (res: any) => {

        console.log(res)
        if (res.message) {
          this.errorGetFromEbay = res.message;
          this.isLoading = false;
          this.cdr.detectChanges();
          return;
        }

        this.ImagesUrlsFromScrape = res.images as string[];
        this.priceFromScrape = res.price;
        this.UPCFromScrape = this.sourceCode;
        this.productNameFromScrape = res.title;
        this.height = res.height ?? ''
        this.width = res.width ?? ''
        this.length = res.length ?? ''
        this.desc = res.description ?? ''
        this.weight = res.weight ?? ''
        this.Model = res.mpn ?? ''
        this.Internet = res.internet ?? ''
        this.Brand = res.brand ?? ''
        this.Dimention = res.dimention ?? ''
        this.SKU = res.sKU ?? ''
        this.sourceCode = '';
        console.log(this.ImagesUrlsFromScrape);
        this.isLoading = false;

        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error scraping the source code. Please ensure it is valid HTML.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
    this.isLoading = false;
    this.cdr.detectChanges();

  }

  getImagesFromScrapeForDuty() {

    if (this.platformToScrape == 'Fergusonhome') {
      this.getImagesFromScrapeForDutyFromFergusonhome()
      return
    }
    console.log('Selected Source for Scraping:', this.selectedSource);
    if (this.selectedSource === 'ebay') {
      this.errorGetFromEbay = '';
      this.getFromEbay()
      return
    }
    if (!this.sourceCode.trim()) {
      this.toastMessage.set('Please paste the source code to scrape.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;
    var formData = new FormData();
    var file = new File([this.sourceCode], 'sourceCode.html', { type: 'text/html' });
    formData.append('file', file);
    this.http.posteData(`Scraper/HomeDepotFileHtmlAnalyse`, formData, true).subscribe(
      (res: any) => {
        console.log(res)
        this.sourceCode = '';
        this.ImagesUrlsFromScrape = res.images as string[];
        this.priceFromScrape = res.price;
        this.UPCFromScrape = res.upc != "Does not Apply" ? res.upc : this.inventory.filter(el => el.inventory_id == this.idItemForBindWithImages)[0].item?.upc;
        this.productNameFromScrape = res.title;
        this.height = res.height
        this.width = res.width
        this.length = res.length
        this.desc = res.desc
        this.weight = res.weight
        this.Model = res.model
        this.Internet = res.internet
        this.Brand = res.brand
        this.Dimention = res.dimention
        this.SKU = res.sku
        console.log(this.ImagesUrlsFromScrape);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error scraping the source code. Please ensure it is valid HTML.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
    this.cdr.detectChanges();
  }

  getImagesFromScrapeForDutyFromFergusonhome() {
    if (!this.sourceCode.trim()) {
      this.toastMessage.set('Please paste the source code to scrape.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;
    var formData = new FormData();
    var file = new File([this.sourceCode], 'sourceCode.html', { type: 'text/html' });
    formData.append('htmlFile', file);
    this.http.posteData(`Scraper/ScrapeByFergusonhomeHtml`, formData, true).subscribe(
      (res: any) => {
        console.log(res)
        this.sourceCode = '';
        this.ImagesUrlsFromScrape = res.images as string[];
        this.priceFromScrape = res.price;
        this.UPCFromScrape = this.inventory.filter(el => el.inventory_id == this.idItemForBindWithImages)[0].item?.upc;
        this.productNameFromScrape = res.title;
        this.height = res.height
        this.width = res.width
        this.length = res.length
        this.desc = res.desc
        this.weight = res.weight
        this.Model = res.model
        this.Internet = res.internet
        this.Brand = res.brand
        this.Dimention = res.dimention
        this.SKU = res.sku
        console.log(this.ImagesUrlsFromScrape);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error scraping the source code. Please ensure it is valid HTML.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
    this.cdr.detectChanges();
  }

  SaveItemForDuty() {
    if (!this.idItemForBindWithImages) {
      this.toastMessage.set('No item selected for binding images.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;

    const payLoad = {
      itemId: this.idItemForBindWithImages,
      ImagesUrls: this.ImagesUrlsFromScrape,
      title: this.productNameFromScrape,
      description: this.desc,
      brand: this.Brand,
      price: parseFloat(this.priceFromScrape) ?? 0,
      height: parseFloat(this.height) ?? 0,
      width: parseFloat(this.width) ?? 0,
      length: parseFloat(this.length) ?? 0,
      model: this.Model,
      weight: parseFloat(this.weight) ?? 0,
      internet: this.Internet,
      sKU: this.SKU,
      upc: this.UPCFromScrape,
      currentInventoryId: this.currentInventoryId
    }

    console.log('Payload for binding images:', payLoad);
    this.http.posteData(`Item/BindImagesWithItemForDuty`, payLoad).subscribe(
      (res: any) => {
        this.isLoading = false;
        console.log('res: ', res);
        this.toastMessage.set('Images successfully bound to the item.');
        this.toastVisible.set(true);
        this.showScrapeDutyModal = false
        this.getInventory();
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error binding images to the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }
  isDeleteingImages: boolean = false;
  deleteSelectedImages() {
    if (!this.selectedImagesToEbay || this.selectedImagesToEbay.length === 0) {
      this.toastMessage.set('Please select at least one image to delete.');
      this.cdr.detectChanges();
      this.toastVisible.set(true);
      this.cdr.detectChanges();
      return;
    }

    const imageNamesToDelete = this.selectedImagesToEbay.map(img => img.itemImageId);
    console.log('Deleting selected images with IDs:', imageNamesToDelete);
    this.isDeleteingImages = true;
    this.http.putData(`Item/DeleteImages`, { imagesIds: imageNamesToDelete }).subscribe(
      (res: any) => {
        this.isDeleteingImages = false;
        this.toastMessage.set('Selected images successfully deleted from the item.');
        this.toastVisible.set(true);
        this.selectedType!.item.images = this.selectedType?.item?.images.filter((img: any) => !this.selectedImagesToEbay.some(selImg => selImg.imageUrl === img.imageUrl));
        this.selectedImagesToEbay = [];
        this.cdr.detectChanges();
      },
      (err) => {
        this.isDeleteingImages = false;
        this.toastMessage.set('Error deleting selected images from the item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }

  ShowDetailsModal(inventory: InventoryModel) {
    this.selectedImagesToEbay = [];
    this.selectedType = inventory;
    this.DetailsModalVisible = true;
    inventory.item.images.map((el: any) => {
      if (el.isPublishedOnEbay) {
        this.selectedImagesToEbay.push(el)
      }
    })
  }

  selectedImagesToEbay: any[] = [];

  toggleImage(image: any) {
    const index = this.selectedImagesToEbay.findIndex(i => i.imageUrl === image.imageUrl);

    if (index === -1) {
      // إضافة
      this.selectedImagesToEbay.push(image);
    } else {
      // حذف
      this.selectedImagesToEbay.splice(index, 1);
    }
  }

  // جلب رقم الصورة
  getImageIndex(image: any): number {
    return this.selectedImagesToEbay.findIndex(i => i.imageUrl === image.imageUrl) + 1;
  }

  // هل الصورة مختارة؟
  isSelected(image: any): boolean {
    return this.selectedImagesToEbay.some(i => i.imageUrl === image.imageUrl);
  }

  ///// Ebay /////////////////////////////////////
  ///////////////////////////////////////////////
  rePublishByEbay(product: any) {
    const token = this.storage.getWithExpiry('ebayToken') //localStorage.getItem('tokenId');
    if (!token) {
      this.isAuthInEbay = false;
      this.toastMessage.set('Please login to publish the product on eBay.');
      this.toastVisible.set(true);
      this.cdr.detectChanges();
      console.log('Please login to publish the product on eBay.')
      return;
    }
    this.PublishingByEbay = true;
    const skuValue = product.item.sku && product.item.sku.trim() !== ''
      ? product.item.sku
      : this.generateUniqueSku();

    const titleValue = product.Product_name
      ? product.Product_name.substring(0, 80)
      : 'Untitled Item';

    const payload = {
      'sku': skuValue,
      'title': titleValue,
      'description': product.product_description,
      'brand': product.item.brand,
      'quantity': Number(product.qty),
      'condition': product.itemCondition?.description ?? 'NEW',
      'imageUrls': (() => {
        const imageUrls = this.selectedImagesToEbay.map(img => img.imageUrl);

        while (imageUrls.length < 8) {
          imageUrls.push(imageUrls[imageUrls.length - 1]);
        }

        return imageUrls;
      })(),

      'price': Number(product.sitePrice.replace('$', '').trim()) ?? product.item?.basePrice,
      'currency': "USD",
      'fulfillmentPolicyId': '373826822023',
      'paymentPolicyId': '373648989023',
      'returnPolicyId': '373648988023',
      'categoryId': (product.category?.ebayCategoryId).toString(),
      'upc': product.item.upc,
      'ebayOfferID': product.ebayOfferID

    };

    console.log(payload)

    this.http.putData(`Ebay/update-product/${token}`, payload).subscribe({
      next: (res) => {
        // this.toastr.success('تم نشر المنتج بنجاح');
        this.toastMessage.set('Product republished successfully');
        this.toastVisible.set(true);
        product.status = "Auto Published"
        this.PublishingByEbay = false;
        console.error(res);
      },
      error: (err) => {
        this.PublishingByEbay = false;
        this.toastMessage.set('Error republishing product');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
        alert('Error republishing product: ' + err.message);
        console.error(err);
      }
    });

  }

  PublishingByEbay: boolean = false;

  isLoading1: boolean = false;
  generateUniqueSku(): string {
    return 'SKU-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  }


  PublishByEbay(product: any) {
    // السعر القديم صار ممكن يكون null بعد التعديل
    if (!(Number((product.sitePrice ?? '').replace('$', '').trim()) > 0)) {
      this.showToast('This product has no price to publish on eBay.');
      return;
    }

    if (product.ebayOfferID && product.status?.trim()?.includes('Auto Published')) {
      this.rePublishByEbay(product)
      return
    }

    if (!this.selectedImagesToEbay || this.selectedImagesToEbay.length === 0) {
      this.toastMessage.set('Please select at least one image to publish the product on eBay.');
      this.toastVisible.set(true);
      this.cdr.detectChanges();
      return;
    }
    if (product.ebayInvID == null || product.ebayInvID == '') {
      const token = this.storage.getWithExpiry('ebayToken') //localStorage.getItem('tokenId');
      if (!token) {
        this.isAuthInEbay = false;
        // this.toastr.error("يجب تسجيل الدخول إلى eBay أولاً");
        this.toastMessage.set('You must log in to eBay first');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
        return;
      }
      this.isLoading1 = true;

      const skuValue = product.item.sku && product.item.sku.trim() !== ''
        ? product.item.sku
        : this.generateUniqueSku();

      const titleValue = product.Product_name
        ? product.Product_name.substring(0, 80)
        : 'Untitled Item';

      const payload = {
        'sku': skuValue,
        'title': titleValue,
        'description': product.product_description,
        'brand': product.item.brand,
        'quantity': Number(product.qty),
        'condition': product.itemCondition?.description ?? 'NEW',
        'imageUrls': (() => {
          const imageUrls = this.selectedImagesToEbay.map(img => img.imageUrl);

          while (imageUrls.length < 8) {
            imageUrls.push(imageUrls[imageUrls.length - 1]);
          }

          return imageUrls;
        })(),
        'price': Number(product.sitePrice.replace('$', '').trim()) ?? product.item?.basePrice,
        'currency': "USD",
        'fulfillmentPolicyId': '373826822023',
        'paymentPolicyId': '373648989023',
        'returnPolicyId': '373648988023',
        'categoryId': (product.category?.ebayCategoryId).toString(),
        'upc': product.item.upc,
        'ebayOfferID': product.ebayOfferID
      };

      console.log(payload)
      this.PublishingByEbay = true;
      this.http.posteData(`Ebay/publish-product/${token}`, payload).subscribe({
        next: () => {
          // this.toastr.success('تم نشر المنتج بنجاح');
          this.toastMessage.set('Product published successfully');
          this.toastVisible.set(true);
          product.status = "Auto Published"
          this.PublishingByEbay = false;
          this.getInventory()
          this.cdr.detectChanges();

        },
        error: (err) => {
          this.PublishingByEbay = false;
          console.error(err);
          let errorMessage = 'Unknown error';
          if (err.error) {
            if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else {
              errorMessage = JSON.stringify(err.error, null, 2);
            }
          }
          if (err.status === 400) {
            alert(errorMessage);
          }
          this.toastMessage.set('Error republishing product');
          this.toastVisible.set(true);
          this.cdr.detectChanges();
        }
      });
    } else {
      this.updateProductOnEbay(product)
    }

  }

  updateProductOnEbay(product: any) {
    const token = this.storage.getWithExpiry('ebayToken') //localStorage.getItem('tokenId');
    if (!token) {
      //this.toastr.error("يجب تسجيل الدخول إلى eBay أولاً");
      this.toastMessage.set('You must log in to eBay first');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading1 = true;

    const imageUrls: string[] = product.item.itemImages
      .filter((img: any) => img.imageSourceLink && img.imageSourceLink.trim() !== '').slice(0, 7)
      .map((img: any) => img.imageSourceLink);

    const skuValue = product.item.sku && product.item.sku.trim() !== ''
      ? product.item.sku
      : this.generateUniqueSku();

    const titleValue = product.item.engName
      ? product.item.engName.substring(0, 80)
      : 'Untitled Item';

    const payload = {
      'sku': skuValue,
      'title': titleValue,
      'description': product.product_description,
      'brand': product.item.brand,
      'quantity': Number(product.qty),
      'condition': product.itemCondition?.description ?? 'NEW',
      'imageUrls': this.selectedImagesToEbay.map(img => img.imageUrl),
      'price': Number(product.sitePrice.replace('$', '').trim()) ?? product.item?.basePrice,
      'currency': "USD",
      'fulfillmentPolicyId': '373826822023',
      'paymentPolicyId': '373648989023',
      'returnPolicyId': '373648988023',
      'categoryId': (product.category?.ebayCategoryId).toString(),
      'upc': product.item.upc,
      'ebayOfferID': product.ebayOfferID
      /////////////////////////////////////////////
    };

    console.log(payload)

    this.http.putData(`Ebay/update-product/${token}`, payload).subscribe({
      next: () => {
        this.isLoading1 = false;

        // this.toastr.info('تم تعديل المنتج بنجاح');
        this.toastMessage.set('Product updated successfully');
        this.toastVisible.set(true);
      },
      error: (err) => {
        this.isLoading1 = false;

        // this.toastr.error('حدث خطأ أثناء تعديل المنتج الرجاء المحاولة مجددًا');
        this.toastMessage.set('Error updating product');
        this.toastVisible.set(true);
        console.error(err);
      }
    });
  }

  loginingInToEbay = false;
  LogInToEbayDiredty(token: string, inputElement: HTMLInputElement) {
    this.loginingInToEbay = true;
    this.http.posteData('Ebay/save-token', {
      'accessToken': token
    }).subscribe(res => {
      console.log(res);
      this.storage.setItem('ebayToken', res.tokenId, 1 * 60 * 60 * 1000) // localStorage.setItem('tokenId', res.tokenId);
      this.toastMessage.set('Token stored successfully');
      this.loginingInToEbay = false;
      this.toastVisible.set(true);
      inputElement.value = '';
      this.isAuthInEbay = true;
    }, (err) => {
      this.toastMessage.set('Failed to store token, please try again');
      this.loginingInToEbay = false;
      this.toastVisible.set(true);
      console.error(err);
    })
  }

  countOfSoldItems: number = 0;
  invIdsSoldOnEbay: { invId: number, qty: number }[] = [];
  isLoading11: boolean = false;
  soldItems: any[] = [];

  GetSoldItems() {
    const token = this.storage.getWithExpiry('ebayToken');
    console.log('Retrieved eBay token:', token);

    if (!token) {
      this.toastMessage.set('You must log in to eBay first');
      this.toastVisible.set(true);
      return;
    }

    this.isLoading11 = true;
    this.http.getAllData(`Ebay/GetSoldItemsAsync/${token}`).subscribe((res: any) => {
      this.soldItems = res
      this.toastMessage.set('Sold items retrieved successfully');
      this.toastVisible.set(true);

      this.countOfSoldItems = res.filter((item: any) =>
        this.isMatchedSku(item)
      ).length;

      this.invIdsSoldOnEbay = res.filter((item: any) =>
        this.isMatchedSku(item)
      ).map((item: any) => {
        const matchingInv = this.inventory.find(inv => inv.item?.sku?.trim() != ''
          && inv.item?.sku?.trim() != null
          && inv.item?.sku?.trim() === item.sku?.trim());

        return { invId: matchingInv?.inventory_id, qty: item.quantity };
      });

      this.showSoldPopup = true;
      this.isLoading11 = false;
      this.cdr.detectChanges();

    }, (err) => {
      this.isLoading11 = false;
      this.toastMessage.set('Failed to retrieve sold items \n please login to eBay and try again');
      this.toastVisible.set(true);
    });
  }
  showSoldPopup = false;

  markAsSold() {
    console.log('Inventory IDs to mark as sold:', this.invIdsSoldOnEbay);
    if (this.invIdsSoldOnEbay.length === 0) return;

    this.http.putData('Inventory/SetRecordsSold', {
      invIds: this.invIdsSoldOnEbay
    })
      .subscribe(() => {
        this.toastMessage.set('Items updated successfully');
        this.toastVisible.set(true);
        this.showSoldPopup = false;

      }, () => {
        this.toastMessage.set('Error updating items');
        this.toastVisible.set(true);
      });
  }


  isMatchedSku(item: any): boolean {
    return this.inventory.some(inv =>
      inv.item?.sku?.trim() != '' && inv.item?.sku?.trim() != null
      && inv.item?.sku?.trim() === item.sku?.trim()
      && inv.status?.includes('Published')
    );
  }

  DeleteInventoryItem(inventoryId?: number) {
    if (!inventoryId) {
      this.toastMessage.set('No inventory item selected for deletion.');
      this.toastVisible.set(true);
      return;
    }
    this.isLoading = true;
    this.http.deleteData(`Inventory/${inventoryId}`).subscribe(
      (res: any) => {
        this.isLoading = false;
        this.toastMessage.set('Inventory item successfully deleted.');
        this.toastVisible.set(true);
        this.inventory = this.inventory.filter(inv => inv.inventory_id !== inventoryId);
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error deleting inventory item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }
  isChangeStatus = false

  togglePublishStatusOnMarketPlase(id: number) {

  }


  copyText(text: string | undefined) {

    if (!text) return;

    navigator.clipboard.writeText(text);
    this.toastMessage.set('Text copied successfully');
    this.toastVisible.set(true);
    this.cdr.detectChanges();

  }

  async downloadAllImages() {

    const images =
      this.selectedImagesToEbay;
    if (!images?.length) {
      return;
    }
    const upc =
      this.selectedType?.item?.upc ??
      'images';

    const body = {
      folderName: upc,
      urls: images.map(
        (x: any) => x.imageUrl
      )
    };

    const response = await fetch(
      'https://apxapi.somee.com/api/Inventory/download-images',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      }
    );

    const blob = await response.blob();
    saveAs(blob, `${upc}.zip`);
  }
  selctedInvId: number = 0
  MarketPlaceOfferUrl: string = ''
  showMarketPlacePopup: boolean = false
  showMarketPlaceModal(id: number | undefined) {
    this.selctedInvId = id ?? 0
    this.showMarketPlacePopup = true
  }

  SetAsPublishedInMarketPlace() {
    if (this.MarketPlaceOfferUrl.length == 0) {
      return;
    }

    this.isChangeStatus = true;
    var payLoad = {
      id: this.selctedInvId,
      url: this.MarketPlaceOfferUrl
    }
    this.http.putData(`Inventory/SetPublishOnMarketPlase`, payLoad).subscribe(
      (res: any) => {
        this.isChangeStatus = false;
        this.toastMessage.set('Inventory item successfully Set Publish On MarketPlase.');
        this.toastVisible.set(true);
        this.inventory.find(inv => inv.inventory_id == this.selctedInvId)!.isPublishedOnMarketPlace = res.status;
        this.showMarketPlacePopup = false
        this.cdr.detectChanges();
      },
      (err) => {
        this.isChangeStatus = false;
        this.toastMessage.set('Error deleting inventory item.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }


  onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;

    if (!input.files) return;

    this.selectedFiles = Array.from(input.files);

    console.log(this.selectedFiles);
  }

  uploadImages(folderId: number) {
    this.loadingImages = true;
    const formData = new FormData();

    this.selectedFiles.forEach(file => {
      formData.append('Images', file);
    });

    formData.append('BusinessId', this.businessId?.toString() || '');
    formData.append('FolderId', folderId.toString());

    this.http.posteData('ImageUploader', formData, true).subscribe({
      next: (res) => {
        console.log(res);
        this.loadingImages = false;
        window.location.reload();
      },
      error: (err) => {
        console.error(err);
        alert('Error uploading images.');
        this.loadingImages = false;
      }
    });
  }

  results: any[] = [];
  loadingResults: boolean = false;
  noDataFound: boolean = false;
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('imageFile', file);

    const token = this.storage.getWithExpiry('ebayToken') //localStorage.getItem('tokenId');
    if (!token) {
      //this.toastr.error("يجب تسجيل الدخول إلى eBay أولاً");
      this.toastMessage.set('You must log in to eBay first');
      this.toastVisible.set(true);
      return;
    }
    this.results = [];
    this.noDataFound = false;
    this.loadingResults = true;
    this.http.posteData(
      `Ebay/SearchByImage/${token}`,
      formData
    ).subscribe({
      next: (res) => {
        if (!res || res.length === 0) {
          this.noDataFound = true;
          this.loadingResults = false;
          return;
        }
        this.results = res;
        this.loadingResults = false;
        this.cdr.detectChanges();
        console.log('RESULT:', res);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingResults = false;
        this.noDataFound = true;
        console.error('ERROR:', err);
      }
    });
  }

  selectItem(item: any) {
    console.log('Selected item:', item);
    this.cdr.detectChanges();
  }


  DeleteOffer(offerId: number) {
    const token = this.storage.getWithExpiry('ebayToken') //localStorage.getItem('tokenId');
    if (!token) {
      this.toastMessage.set('You must log in to eBay first');
      this.toastVisible.set(true);
      return;
    }

    this.http.deleteData(`Ebay/delete-ebay-offer/${token}/${offerId}`).subscribe({
      next: (res) => {
        this.toastMessage.set('Offer deleted successfully');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
        window.location.reload();
      },
      error: (err) => {
        this.toastMessage.set('Error deleting offer');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
        console.error('Error deleting offer:', err);
      }
    })
  }

  //////////////
  showAddItemModal = false;
  searchText = '';
  items: any[] = [];
  selectedItem: any = null;
  price: number | null = null;
  quantity: number = 1;
  messsage = '';
  messsageEmpty = '';

  openAddItemModal() {
    this.searchText = ''
    this.showAddItemModal = true;
  }


  searchItems() {
    this.messsage = 'Searching ...'
    this.messsageEmpty = ''
    this.cdr.detectChanges()
    this.items = []
    if (this.searchText.length < 2) {
      this.items = [];
      return;
    }

    this.http.getAllData(`Item/GetItemsFromItemTbl/${this.searchText}`).subscribe((res: any) => {
      console.log(res)
      if (res.length == 0) {
        this.messsageEmpty = "No items matched"
        this.messsage = ''
        this.cdr.detectChanges()
        return
      }
      this.messsage = ''
      this.items = res
      this.cdr.detectChanges()
    }, (error) => {

    })
  }

  selectItemFromDb(item: any) {
    this.selectedItem = item;
    this.searchText = item.name;
    this.price = item.basePrice;
    this.items = [];
  }



  saveItem() {
    if (!this.selectedItem) {
      alert("Please select item");
      return;
    }

    let model = {
      itemId: this.selectedItem.itemId,
      invPrice: this.price,
      qty: this.quantity,
      sizeId: null,
      PlatformId: null,
      BusinessId: this.businessId
    };

    this.http.posteData('Inventory', model).subscribe(res => {
      this.getInventory()
    }, (error) => {
      alert(error)
    })
  }

  decrisingQty = false;
  selectedInvId?: number;

  DecreaseQty(invId: number) {
    this.selectedInvId = invId;
    this.decrisingQty = true;

    this.http.putData(`Inventory/DecreaseQty/${invId}`, {}).subscribe(
      (res: any) => {
        this.decrisingQty = false;

        const item = this.inventory.find(t => t.inventory_id === invId);
        if (item) {
          item.qty = Math.max(0, (item.qty ?? 0) - 1);
        }

        this.selectedInvId = undefined;
        this.cdr.detectChanges();
      },
      (error) => {
        this.decrisingQty = false;
        this.selectedInvId = undefined;
        this.cdr.detectChanges();
        alert(error.message)
      }
    );
  }

  galleryItemId?: number;
  savingRotated = false;

  ShowAllImages(images: any[] | undefined, itemId?: number) {
    if (!images || images.length === 0) return;
    this.selectedImages = images;           // نفس المصفوفة الموجودة في الكارت
    this.galleryItemId = itemId;
    this.selectedImageIndex = 0;
    this.imagesModalVisible = true;
  }


  closeImagesModal() {
    this.imagesModalVisible = false;
    this.selectedImages = [];
  }

  selectImage(index: number) {
    this.selectedImageIndex = index;
  }

  deleteImage(id: number) {
    this.http.deleteData(`Inventory/DeleteImage/${id}`).subscribe(res => {
      this.selectedImages.splice(this.selectedImageIndex, 1);

      if (this.selectedImages.length === 0) {
        this.selectedImageIndex = 0;
      } else if (this.selectedImageIndex >= this.selectedImages.length) {
        this.selectedImageIndex = this.selectedImages.length - 1;
      }
      this.cdr.detectChanges()
    });
  }

  removeImageField(index: number) {
    URL.revokeObjectURL(this.selectedNewImages[index].previewUrl);
    this.selectedNewImages.splice(index, 1);
  }


  onFilesSelecteds(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    Array.from(input.files).forEach(file => {
      const previewUrl = URL.createObjectURL(file);
      this.selectedNewImages.push({ file, previewUrl });
    });

    input.value = ''; // يسمح باختيار نفس الملف مرة ثانية إذا حُذف بالغلط
  }
  uploadingImages = false
  BindImagesWithItem() {
    console.log('>>> NEW VERSION 2');
    if (!this.selectedNewImages.length) return;
    this.uploadingImages = true;

    const form = new FormData();

    this.selectedNewImages.forEach(({ file }, index) => {
      if (file instanceof File) {
        form.append('Images', file, file.name);
      } else {
        console.error('ملف غير صالح في الموقع:', index, file);
      }
    });

    this.http.putData(`Inventory/BindImagesWithItem/${this.currentItemId}`, form, true)
      .subscribe({
        next: (res: any) => {
          const item = this.inventory.find(el => el.item.itemId === this.currentItemId)?.item;
          if (item) item.images.push(...res.newImages);
          console.log(res)
          // تحرير روابط المعاينة من الذاكرة قبل التفريغ
          this.selectedNewImages.forEach(img => URL.revokeObjectURL(img.previewUrl));
          this.selectedNewImages = [];
          this.uploadingImages = false;
          this.cdr.detectChanges()
        },
        error: (err) => {
          console.error('فشل رفع الصور:', err);
          this.uploadingImages = false;
        }
      });
  }

  getingPlatformsScraps = false;
  showPlatformsScrapsBool = false;
  UpcForScrape?: string;
  SkuForScrape?: string;

  showPlatformsScraps(upc: string, sku: string, itemId: number) {
    this.getingPlatformsScraps = true;
    this.showPlatformsScrapsBool = true;
    this.UpcForScrape = upc;
    this.SkuForScrape = sku
    this.currentItemId = itemId;
    this.cdr.detectChanges();
    console.log('>>> SHOW PLATFORMS SCRAPS');
    const currentBusiness = localStorage.getItem('businessId');
    this.http.getAllData(`Platform/${currentBusiness}`).subscribe(
      (res: any) => {
        console.log('Platforms Scraps:', res);
        this.platformsScraps = res;
        this.showPlatformsScrapsBool = true;
        this.getingPlatformsScraps = false;

        this.cdr.detectChanges();

      },
      (err) => {
        console.error('Error fetching platforms scraps:', err);
      }
    );
  }

  selectPlatform(platform: any) {
    this.scrapedProduct = null;
    this.selectedPlatform = platform;
    console.log(this.selectedPlatform)
    // Close platforms modal
    this.showPlatformsScrapsBool = false;
    // Open selected platform modal
    this.showScrapDetailsBool = true;

  }

  scrapedProduct: any = null;
  isScraping = false;

  // ===================================================================
  // أضف/استبدل هذه الخصائص والدوال داخل الـ Component
  // ===================================================================

  currentScrapedImageIndex = 0;
  showFullDescription = false;
  htmlContent = '';

  startScraping(platform: string) {
    const term = this.isUpc ? encodeURIComponent((this.UpcForScrape ?? '').toString().trim()) : encodeURIComponent((this.SkuForScrape ?? '').toString().trim());
    console.log(term)
    if (!term) {
      this.isUpc ? alert('Please enter a UPC first') : alert('Please enter a Sku first');
      return;
    }
    if (this.selectedPlatform?.description == 'eBay') {
      this.scrapedProduct = null;
      this.currentScrapedImageIndex = 0;
      this.showFullDescription = false;

      const raw = localStorage.getItem('ebayToken');
      const parsed = raw ? JSON.parse(raw) : null;
      const ebayToken = parsed && Date.now() < parsed.expiry ? parsed.value : null;

      if (!ebayToken) {
        alert('You must log in to eBay first');
        return;
      }

      this.isScraping = true;
      this.http.getAllData(`Ebay/search-ebay-product/${ebayToken}/${term}`).subscribe({
        next: (res: any) => {
          console.log('Scraped product from eBay:', res);
          this.scrapedProduct = res?.itemId ? this.normalizeEbayProduct(res) : null;
          if (!this.scrapedProduct) {
            alert('No product found for this UPC');
          }
          this.isScraping = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error scraping from eBay:', err);
          alert(err?.error?.message || 'Error scraping from eBay');
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return;
    }

    this.scrapedProduct = null;
    this.currentScrapedImageIndex = 0;
    this.showFullDescription = false;

    if (this.selectedPlatform?.description == 'Home Depot') {
      this.isScraping = true;

      this.http.getAllData(`AutoScraper/HomeDepotSearch?searchTerm=${term}`).subscribe({
        next: (res: any) => {
          console.log('Scraped product from Home Depot:', res);

          // الرد الآن هو المنتج نفسه مباشرة (وليس res.products)
          this.scrapedProduct = res?.id ? this.normalizeProduct(res) : null;
          if (!this.scrapedProduct) {
            alert('No product found for this UPC');
          }

          this.showScrapDetailsBool = true;
          this.isScraping = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error scraping from Home Depot:', err);
          const message = err?.error?.message || 'Error scraping from Home Depot';
          const details = err?.error?.details ? '\n' + err.error.details : '';
          alert(message + details);
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return
    }

    if (this.selectedPlatform?.description == 'fergusonhome') {
      this.isScraping = true;

      this.http.getAllData(`AutoScraper/ScrapeByFergusonhomeHtml?searchTerm=${term}`).subscribe({
        next: (res: any) => {
          console.log('Scraped product from Home Depot:', res);

          // الرد الآن هو المنتج نفسه مباشرة (وليس res.products)
          this.scrapedProduct = res?.id ? this.normalizeProduct(res) : null;
          if (!this.scrapedProduct) {
            alert('No product found for this UPC');
          }

          this.showScrapDetailsBool = true;
          this.isScraping = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error scraping from Home Depot:', err);
          const message = err?.error?.message || 'Error scraping from Home Depot';
          const details = err?.error?.details ? '\n' + err.error.details : '';
          alert(message + details);
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return
    }

    if (this.selectedPlatform?.description == 'SHEIN') {
      this.isScraping = true;

      this.http.getAllData(`AutoScraper/SheinSearchBYSKU?query=${term}`).subscribe({
        next: (res: any) => {
          console.log('Scraped product from SHEIN:', res);

          this.scrapedProduct = res?.goods_id ? this.normalizeSheinProduct(res) : null;
          if (!this.scrapedProduct) {
            alert('No product found for this SKU');
          }

          this.showScrapDetailsBool = !!this.scrapedProduct;
          this.isScraping = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error scraping from SHEIN:', err);
          const message = err?.error?.message || 'Error scraping from SHEIN';
          const details = err?.error?.details ? '\n' + err.error.details : '';
          alert(message + details);
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return;
    }

    if (this.selectedPlatform?.description == 'Bing') {
      this.isScraping = true;

      this.http.getAllData(`AutoScraper/SheinProductIdSearchByBing?searchTerm=${term}`).subscribe({
        next: (res: any) => {
          console.log('Scraped product from Bing:', res);

          this.scrapedProduct = res?.goods_id ? this.normalizeSheinProduct(res) : null;
          if (!this.scrapedProduct) {
            alert('No product found for this SKU');
          }

          this.showScrapDetailsBool = !!this.scrapedProduct;
          this.isScraping = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error scraping from Bing:', err);
          const message = err?.error?.message || 'Error scraping from Bing';
          const details = err?.error?.details ? '\n' + err.error.details : '';
          alert(message + details);
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return;
    }

    if (this.selectedPlatform?.description == 'mex.somee.com') {
      this.isScraping = true;

      this.http.getAllData(`Item/GetItemFromDbMax2024/${term}`).subscribe({
        next: (res: any) => {
          console.log('Item from mex DB:', res);

          this.scrapedProduct = res ? this.normalizeDbItem(res) : null;
          this.showScrapDetailsBool = !!this.scrapedProduct;
          this.isScraping = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading item from mex DB:', err);
          // 404 يعني أن الـ SKU غير موجود في القاعدة
          const message = err?.status === 404
            ? 'No product found for this SKU'
            : err?.error?.message || 'Error loading item from mex.somee.com';
          alert(message);
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return;
    }

    if (this.selectedPlatform?.description == 'HD Manual Scrape') {
      const html = this.htmlContent?.trim();
      if (!html) {
        alert('Please paste the HTML content first');
        return;
      }

      // تحويل نص الـ textarea لملف HTML
      const htmlFile = new File([html], 'page.html', { type: 'text/html' });

      const formData = new FormData();
      formData.append('file', htmlFile, htmlFile.name);

      this.isScraping = true;

      this.http.posteData(`Scraper/HomeDepotFileHtmlAnalyse`, formData).subscribe({
        next: (res: any) => {
          console.log('Scraped from HTML:', res);

          this.scrapedProduct = res ? this.normalizeHdFileProduct(res) : null;
          this.showScrapDetailsBool = !!this.scrapedProduct;
          this.isScraping = false;
          this.htmlContent = '';
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error scraping HTML:', err);
          const message = err?.status === 400
            ? err?.error?.message || 'Invalid or empty HTML content'
            : err?.error?.message || 'Error scraping HTML';
          alert(message);
          this.isScraping = false;
          this.cdr.detectChanges();
        },
      });
      return;
    }
  }


  /** تحويل رد HomeDepotFileHtmlAnalyse لنفس شكل Home Depot */
  private normalizeHdFileProduct(p: any) {
    const clean = (v: any) => (v ?? '').toString().trim();

    // الصور: حذف المكرر
    const images: string[] = [...new Set<string>(
      (p.images ?? []).filter((x: any) => typeof x === 'string' && x)
    )];

    // المقاسات كـ specifications حتى تشتغل getSpecNumber بـ UpdateItemDataFromScraping
    const dims = [
      { label: 'Product Height', detail: clean(p.height) },
      { label: 'Product Width', detail: clean(p.width) },
      { label: 'Product Depth', detail: clean(p.length) },
      { label: 'Product Weight', detail: clean(p.weight) },
    ].filter(a => a.detail);

    const highlights = [
      p.internet ? `Internet #${p.internet}` : null,
      p.model ? `Model #${p.model}` : null,
    ].filter(Boolean);

    return {
      ...p,
      item_id: clean(p.internet) || null,
      name: clean(p.title),
      description: clean(p.desc),
      model_number: clean(p.model) || null,
      upc: clean(p.upc) || this.UpcForScrape || null,
      sku: clean(p.sku) || null,
      url: null,
      min_order_qty: null,
      saves_count: null,

      avg_rating: null,
      review_count: 0,

      pricing: {
        current_price: p.price != null && p.price !== '' ? Number(p.price) : null,
      },

      images,
      brandName: clean(p.brand),
      brandUrl: null,

      highlights,
      breadcrumbs: [],
      specifications: dims.length ? [{ group: 'Dimensions', attributes: dims }] : [],
      availability: null,
    };
  }



  private normalizeDbItem(i: any) {
    const images = [
      ...(Array.isArray(i?.itemImages)
        ? i.itemImages
        : Array.isArray(i?.images)
          ? i.images
          : [])
    ]
      .map((img: any) =>
        typeof img === 'string'
          ? img
          : img?.imageUrl ?? img?.url
      )
      .filter(Boolean) as string[];

    // إضافة الصورة الرئيسية إن لم تكن موجودة
    if (i?.imgUrl && !images.includes(i.imgUrl)) {
      images.push(i.imgUrl);
    }

    return {
      id: i?.itemId ?? i?.id ?? i?.sku,
      sku: i?.sku ?? null,
      title: i?.itemDescription ?? i?.name ?? i?.title ?? i?.sku ?? '',
      brand: i?.brand ?? null,
      price: i?.price ?? i?.basePrice ?? null,
      originalPrice: null,
      currency: 'USD',
      images,
      description: i?.itemDetails ?? i?.description ?? '',
      category: i?.category?.name ?? null,
      url: null,
      source: 'mex.somee.com',
    };
  }

  private normalizeSheinProduct(p: any) {
    const sale = p?.pricing?.sale_price;
    const retail = p?.pricing?.retail_price;

    // SHEIN لا يرجع وصفًا نصيًا، فنبنيه من المواصفات
    const attributes: { name: string; value: string }[] =
      (p?.attributes ?? []).filter((a: any) => a?.name && a?.value);
    const description = attributes.map(a => `${a.name}: ${a.value}`).join('\n');

    // لون المنتج الحالي
    const color =
      attributes.find(a => a.name === 'Color')?.value ??
      p?.options?.find((o: any) => o.is_main)?.values
        ?.find((v: any) => v.goods_id === p.goods_id)?.value ??
      null;

    // المقاسات مع المخزون والسعر
    const sizes = (p?.sizes ?? []).map((s: any) => ({
      size: s.size,
      skuCode: s.sku_code,
      stock: s.stock ?? 0,
      inStock: !!s.in_stock,
      price: s.price?.amount ?? null,
    }));

    return {
      id: p.goods_id,
      sku: p.sku,
      title: p.name,
      brand: p.brand?.name ?? p.store?.name ?? null,
      price: sale?.amount ?? retail?.amount ?? null,
      originalPrice: retail?.amount ?? null,
      currency: sale?.currency ?? retail?.currency ?? 'USD',
      discountPercent: p.pricing?.discount_percent ?? null,
      images: (p.images ?? []).filter(Boolean) as string[],
      description,
      attributes,
      category: p.category?.name ?? null,
      categoryPath: p.category?.breadcrumb ?? [],
      color,
      sizes,
      inStock: !!p.in_stock,
      stock: p.stock ?? null,
      url: p.link,
      source: 'SHEIN',
    };
  }

  /** تحويل ريسبونس eBay لنفس شكل Home Depot */
  private normalizeEbayProduct(p: any) {
    const specs: any[] = p.specifications ?? [];

    return {
      ...p,
      item_id: p.itemId?.split('|')[1] ?? p.itemId ?? null,   // v1|356345242348|0 → 356345242348
      name: p.title ?? '',
      description: p.description ?? '',
      model_number: p.mpn ?? p.model ?? null,
      upc: p.upc ?? this.UpcForScrape ?? null,
      sku: p.sku ?? null,
      url: p.itemWebUrl ?? null,
      min_order_qty: null,
      saves_count: null,

      avg_rating: null,
      review_count: 0,

      pricing: {
        current_price: p.price != null ? Number(p.price) : null,
      },

      images: (p.images ?? []).filter((x: any) => typeof x === 'string' && x),
      brandName: p.brand ?? '',
      brandUrl: null,

      highlights: [
        p.condition ? `Condition: ${p.condition}` : null,
        p.store ? `Seller: ${p.store}` : null,
      ].filter(Boolean),

      breadcrumbs: [],

      specifications: specs.length ? [{
        group: 'Item Specifics',
        attributes: specs.map((s: any) => ({
          label: s.label ?? s.name ?? s.key ?? '',
          detail: s.detail ?? s.value ?? (Array.isArray(s.values) ? s.values.join(', ') : ''),
        })),
      }] : [],

      availability: null,
    };
  }

  /** توحيد شكل البيانات حتى يكون الـ template بسيطاً وآمناً */
  private normalizeProduct(p: any) {
    const images: string[] = Array.isArray(p.images)
      ? p.images.flat().filter((x: any) => typeof x === 'string' && x)
      : [];

    return {
      ...p,
      item_id: p.id ?? p.item_id ?? null,
      model_number: p.model_number ?? null,
      upc: p.upc ?? null,
      sku: p.sku ?? p.store_sku ?? null,
      min_order_qty: p.minimum_order_quantity ?? p.min_order_qty ?? null,
      saves_count: p.saves_count ?? null,
      url: p.url ?? p.link ?? null,
      name: p.name ?? '',

      avg_rating: p.rating?.average ?? p.avg_rating ?? null,
      review_count: p.rating?.count ?? p.review_count ?? 0,

      pricing: {
        current_price: p.pricing?.current_price ?? p.pricing?.price ?? null,
      },

      images,
      brandName: typeof p.brand === 'string' ? p.brand : (p.brand?.name ?? ''),
      brandUrl: (typeof p.brand === 'object' ? p.brand?.url : null) ?? p.brand_link ?? null,

      highlights: p.highlights ?? [],
      breadcrumbs: (p.breadcrumbs ?? []).map((b: any) => ({
        label: b.label ?? b.name,
        url: b.url ?? b.link,
      })),
      specifications: (p.specifications ?? []).map((g: any) => ({
        group: g.group,
        attributes: (g.attributes ?? g.specs ?? []).map((a: any) => ({
          label: a.label ?? a.name,
          detail: a.detail ?? a.value,
        })),
      })),
      availability: p.availability ?? null,
    };
  }

  // ======================= Image gallery =======================

  get scrapedImages(): string[] {
    return this.scrapedProduct?.images ?? [];
  }


  selectScrapedImage(index: number) {
    this.currentScrapedImageIndex = index;
  }

  // ======================= Rating =======================

  /** يرجع نوع النجمة: full / half / empty */
  starType(position: number): 'full' | 'half' | 'empty' {
    const rating = Number(this.scrapedProduct?.avg_rating ?? 0);
    if (rating >= position) return 'full';
    if (rating >= position - 0.5) return 'half';
    return 'empty';
  }
  UpdateItemDataFromScraping() {
    if (!this.scrapedProduct) {
      this.toastMessage.set('No scraped product data available to update.');
      this.toastVisible.set(true);
      return;
    }

    this.isLoading = true;
    const p = this.scrapedProduct;

    const payload = {
      description: p.name,
      brand: p.brandName ?? (typeof p.brand === 'string' ? p.brand : p.brand?.name) ?? '',
      model: p.model_number,
      itemPrice: Number(p.pricing?.current_price) || 0, images: (p.images || []).flat(),
      //////////////////////////////////////////////
      details: p.description,
      sku: p.sku,
      upc: p.upc,
      item_number_id: p.item_id,
      height: this.getSpecNumber('product height', 'height'),
      width: this.getSpecNumber('product width', 'width'),
      deepEqual: this.getSpecNumber('product depth', 'depth', 'length'),
      weight: this.getSpecNumber('product weight', 'weight'),
      color: this.getSpec('color family', 'color/finish', 'color'),
    };

    console.log('Payload for updating item data from scraping:', payload);
    console.log('currentItemId', this.currentItemId);
    this.http.putData(`Item/UpdateItemDataFromScraping/${this.currentItemId}`, payload).subscribe(
      (res: any) => {
        this.isLoading = false;
        this.toastMessage.set('Item data updated successfully from scraping.');
        this.toastVisible.set(true);
        this.getInventory();
        this.showScrapDetailsBool = false;
        this.cdr.detectChanges();
      },
      (err) => {
        this.isLoading = false;
        this.toastMessage.set('Error updating item data from scraping.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      }
    );
  }

  /** يرجع النص كما هو (للون مثلاً) */
  private getSpec(...keywords: string[]): string | null {
    const groups: any[] = this.scrapedProduct?.specifications ?? [];
    for (const keyword of keywords) {
      const k = keyword.toLowerCase();
      for (const group of groups) {
        const attr = (group.attributes ?? []).find((a: any) =>
          (a.label ?? '').toLowerCase().includes(k)
        );
        if (attr?.detail) return attr.detail.replace(/<[^>]*>/g, '').trim();
      }
    }
    return null;
  }

  private getSpecNumber(...keywords: string[]): number | null {
    const text = this.getSpec(...keywords);
    if (!text) return null;
    const match = text.replace(/,/g, '').match(/\d*\.?\d+/);
    return match ? parseFloat(match[0]) : null;
  }


  nextScrapedImage() {
    const images = this.scrapedProduct?.images?.flat() || [];

    if (!images.length) return;

    this.currentScrapedImageIndex =
      (this.currentScrapedImageIndex + 1) % images.length;
  }

  previousScrapedImage() {
    const images = this.scrapedProduct?.images?.flat() || [];

    if (!images.length) return;

    this.currentScrapedImageIndex =
      (this.currentScrapedImageIndex - 1 + images.length) % images.length;
  }

  private dataUrlToFile(dataUrl: string, fileName: string): File {
    const [meta, data] = dataUrl.split(',');
    const mime = meta.match(/:(.*?);/)?.[1] ?? 'image/png';
    const bytes = atob(data);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return new File([arr], fileName, { type: mime });
  }

  /**
   * حفظ الصورة المعدّلة على السيرفر
   * @param replace true = استبدال الصورة الأصلية، false = إضافتها كصورة جديدة
   */
  saveEditedImage(replace: boolean) {
    const itemId = this.idItemForBindWithImages;
    if (!this.croppedImage || !itemId) return;

    this.savingEditedImage = true;

    const ext = this.croppedImage.startsWith('data:image/jpeg') ? 'jpg' : 'png';
    const file = this.dataUrlToFile(this.croppedImage, `edited-${itemId}-${Date.now()}.${ext}`);

    const form = new FormData();
    form.append('Images', file, file.name);

    this.http.putData(`Inventory/BindImagesWithItem/${itemId}`, form, true).subscribe({
      next: (res: any) => {
        const item = this.inventory.find(el => el.item?.itemId === itemId)?.item;
        if (item) item.images.push(...(res?.newImages ?? []));

        const oldId = this.editingImage?.itemImageId;
        if (replace && oldId) {
          this.http.deleteData(`Inventory/DeleteImage/${oldId}`).subscribe({
            next: () => {
              if (item) item.images = item.images.filter((img: any) => img.itemImageId !== oldId);
              this.finishSaveEdited('Image replaced successfully.');
            },
            error: () => this.finishSaveEdited('Edited image saved, but the old image could not be deleted.'),
          });
        } else {
          this.finishSaveEdited('Edited image saved as a new image.');
        }
      },
      error: (err) => {
        console.error('Error saving edited image:', err);
        this.savingEditedImage = false;
        this.toastMessage.set('Error saving the edited image.');
        this.toastVisible.set(true);
        this.cdr.detectChanges();
      },
    });
  }

  private finishSaveEdited(message: string) {
    this.savingEditedImage = false;
    this.modalVisible = false;
    this.editingImage = null;
    this.toastMessage.set(message);
    this.toastVisible.set(true);
    this.cdr.detectChanges();
  }

  /** تنزيل الصورة المعدّلة على الجهاز (file-saver مستورد عندك أصلاً) */
  downloadEditedImage() {
    if (!this.croppedImage) return;
    const ext = this.croppedImage.startsWith('data:image/jpeg') ? 'jpg' : 'png';
    const file = this.dataUrlToFile(this.croppedImage, `edited-image.${ext}`);
    saveAs(file, file.name);
  }


  private rotateImageToFile(url: string, degrees: number): Promise<File> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const rad = (degrees * Math.PI) / 180;
        const swap = degrees === 90 || degrees === 270;
        const canvas = document.createElement('canvas');
        canvas.width = swap ? img.naturalHeight : img.naturalWidth;
        canvas.height = swap ? img.naturalWidth : img.naturalHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) return reject('Canvas not supported');
        ctx.fillStyle = '#fff';                       // خلفية بيضاء بدل الشفافية
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rad);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

        canvas.toBlob(
          blob => blob
            ? resolve(new File([blob], `rotated-${Date.now()}.jpg`, { type: 'image/jpeg' }))
            : reject('Failed to export image'),
          'image/jpeg',
          0.92
        );
      };
      img.onerror = () => reject('Could not load image (CORS?)');
      img.src = url;
    });
  }

  /** حفظ التدوير: رفع الصورة المدوّرة ثم حذف الأصلية واستبدالها في نفس المكان */
  async saveRotatedImage(rotInput: HTMLInputElement, zoomInput: HTMLInputElement) {
    const degrees = ((rotInput.valueAsNumber % 360) + 360) % 360;
    const current = this.selectedImages[this.selectedImageIndex];
    const itemId = current?.itemId ?? this.galleryItemId;
    if (!degrees || !current || !itemId) return;

    this.savingRotated = true;
    this.cdr.detectChanges();

    try {
      const file = await this.rotateImageToFile(current.imageUrl, degrees);
      const form = new FormData();
      form.append('Images', file, file.name);

      this.http.putData(`Inventory/BindImagesWithItem/${itemId}`, form, true).subscribe({
        next: (res: any) => {
          const newImage = res?.newImages?.[0];
          if (!newImage) { this.finishRotate('Image saved, but no data returned.'); return; }

          this.http.deleteData(`Inventory/DeleteImage/${current.itemImageId}`).subscribe({
            next: () => {
              // استبدال الصورة في نفس الموقع (يتحدث الكارت تلقائياً لأنها نفس المصفوفة)
              this.selectedImages.splice(this.selectedImageIndex, 1, newImage);
              rotInput.valueAsNumber = 0;
              zoomInput.valueAsNumber = 1;
              this.finishRotate('Rotated image saved successfully.');
            },
            error: () => {
              this.selectedImages.push(newImage);
              this.finishRotate('Rotated image saved, but the original could not be deleted.');
            },
          });
        },
        error: () => this.finishRotate('Error saving rotated image.'),
      });
    } catch (e) {
      console.error(e);
      this.finishRotate('Could not process the image (it may be blocked by CORS).');
    }
  }

  private finishRotate(message: string) {
    this.savingRotated = false;
    this.toastMessage.set(message);
    this.toastVisible.set(true);
    this.cdr.detectChanges();
  }

  /** فتح الصورة الحالية في الـ cropper للقص */
  openCropperFromGallery() {
    const current = this.selectedImages[this.selectedImageIndex];
    if (!current) return;
    this.editingImage = current;
    this.idItemForBindWithImages = current.itemId ?? this.galleryItemId;
    this.imagesModalVisible = false;
    this.openModal(current.imageUrl);
  }


  CopyUpc(upc: string | undefined) {
    if (upc) {
      navigator.clipboard.writeText(upc)
      this.toastMessage.set('Text copied successfuly')
      this.toastVisible.set(true);
      this.cdr.detectChanges();

    } else {
      this.toastMessage.set('Data is empty')
      this.toastVisible.set(true);
      this.cdr.detectChanges();
    }
  }

  filteredInventory = [...this.inventory];

  filterInventoryBySearch() {
    if (!this.searchText.trim()) {

      this.inventory = [...this.tempInventory];
      return;
    }
    this.inventory = this.inventory.filter(item =>
      item.item.sku?.toLowerCase().includes(this.searchText.toLowerCase()) ||
      item.item.upc?.toLowerCase().includes(this.searchText.toLowerCase()) ||
      item.item.title?.toLowerCase().includes(this.searchText.toLowerCase()) ||
      item.item.description?.toLowerCase().includes(this.searchText.toLowerCase())
    );
  }
}

// {
//   "sku": "SKU-mrafm7ro-GSW2U6",
//   "title": "Chapman and Myers Collection Wall Sconce In Brushed Nickel",
//   "description": "Chapman and Myers Collection Wall Sconce In Brushed Nickel condition is new just opened box to inspect CHAPMAN & MYERS SUSSEX SMALL FRAMED SCONCE IN POLISHED NICKEL WITH ANTIQUE MIRROR WALL LIGHT W5\" X H12.25",
//   "brand": "Visual Comfort",
//   "quantity": 1,
//   "condition": "NEW",
//   "imageUrls": [
// "https://res.cloudinary.com/dianvimfq/image/upload/v1783115049/users/681c26b2-62c6-4ae0-ab7c-3c851e91c3d6/mxyotluvospegc6s8zxe.jpg",
// "https://res.cloudinary.com/dianvimfq/image/upload/v1783139645/users/681c26b2-62c6-4ae0-ab7c-3c851e91c3d6/x8kmvadadsu1ghjbsq7p.jpg",
// "https://i.ebayimg.com/images/g/sv8AAeSwjcxqGdYe/s-l1600.jpg",
// "https://i.ebayimg.com/images/g/JFIAAeSwq~tqGdYf/s-l1600.jpg",
// "https://res.cloudinary.com/dianvimfq/image/upload/v1783367569/users/681c26b2-62c6-4ae0-ab7c-3c851e91c3d6/pyqps0kzb7styxv9tts6.jpg",
// "https://res.cloudinary.com/dianvimfq/image/upload/v1783367572/users/681c26b2-62c6-4ae0-ab7c-3c851e91c3d6/qzxz5b3bzgtydrij2ox0.jpg",
// "https://res.cloudinary.com/dianvimfq/image/upload/v1783367572/users/681c26b2-62c6-4ae0-ab7c-3c851e91c3d6/qzxz5b3bzgtydrij2ox0.jpg",
// "https://res.cloudinary.com/dianvimfq/image/upload/v1783367572/users/681c26b2-62c6-4ae0-ab7c-3c851e91c3d6/qzxz5b3bzgtydrij2ox0.jpg"
//   ],
//   "price": 435,
//   "currency": "USD",
//   "fulfillmentPolicyId": "373826822023",
//   "paymentPolicyId": "373648989023",
//   "returnPolicyId": "373648988023",
//   "categoryId": "116880",
//   "ebayOfferID": "",
//   "upc": "206311922305",
// }







