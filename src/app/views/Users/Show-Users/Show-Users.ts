import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { RouterLink, RouterOutlet } from '@angular/router';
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
  ButtonCloseDirective,
  ModalBodyComponent,
  ModalComponent,
  ModalFooterComponent,
  ModalHeaderComponent,
  ModalTitleDirective
} from '@coreui/angular';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { BusinessType } from '../../../Models/Business/BusinessType';
import { CommonModule } from '@angular/common';
import { IconModule } from '@coreui/icons-angular';
import { Country } from '../../../Models/CountryModel';
import { ServiceModel } from '../../../Models/ServiceModel';
import { UserModel } from '../../../Models/UserModel';

@Component({
  selector: 'app-button-groups',
  templateUrl: './Show-Users.html',
  imports: [RowComponent, ColComponent, CardComponent, IconModule, ModalModule,
    CardHeaderComponent, CardBodyComponent, ButtonGroupComponent,
    ButtonDirective, RouterLink, ReactiveFormsModule,
    FormCheckLabelDirective, ButtonToolbarComponent,
    InputGroupComponent, InputGroupTextDirective, RouterLink, RouterOutlet,
    FormControlDirective, DropdownComponent, FormsModule, CommonModule,
    DropdownToggleDirective, DropdownMenuDirective,
    DropdownItemDirective, DropdownDividerDirective,
    ButtonDirective,
    ProgressComponent,
    ToasterComponent,
    ToastComponent,
    ToastHeaderComponent, ModalComponent,
    ModalHeaderComponent,
    ModalTitleDirective,
    ButtonCloseDirective,
    ModalBodyComponent,
    ModalFooterComponent,
    ButtonDirective,

    ToastBodyComponent]
})
export class ShowUsersComponent implements OnInit {

  Users: UserModel[] = [];
  User: UserModel = new UserModel();
  message?: string
  isLoading: boolean = false;
  showDeleteModal: boolean = false;
  selectedType?: UserModel;
  ///// for toastr ////////
  position = 'top-end';
  toastVisible = signal(false);
  toastMessage = signal('');
  percentage = signal(0);
  autoHideToast = signal(true);
busId?: number
  constructor(private http: HttpConnectService, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.busId = Number(localStorage.getItem('businessId'))
    this.getAllUsers()
  }

  getAllUsers() {
    this.isLoading = true;
    this.http.getAllData(`Account/getAllUsers/${this.busId}`).subscribe(
      (res: any) => {
        console.log(res);
        this.Users = (res as any[]).map(item => new UserModel({

          id: item.id,
          userName: item.customerName,
          email: item.email,
          userPassword: item.userPassword,
          customerId: item.globalCustomerId,
          roles: item.roles,
          businesses: item.businesses,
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

  confirmDelete(type: UserModel) {
    this.selectedType = type;
    this.showDeleteModal = true;
  }
  ShowEditPasswordModal: boolean = false;
  newPassword: string = '';
  ShowEditPassword(type: UserModel) {
    this.selectedType = type;
    this.ShowEditPasswordModal = true;
  }

  updatePassword(userId: string) {
    if (!this.selectedType || !this.newPassword) return;
    this.http.putData(`Account/${userId}`, { "newPasswor": this.newPassword }).subscribe((res) => {
      console.log(res);
      this.ShowEditPasswordModal = false;
      this.toastMessage.set(`Password for ${this.selectedType?.userName} updated successfully`);
      this.toastVisible.set(true);
      this.getAllUsers();
    }, (error) => {
      this.toastMessage.set(`An error occured during password update (${this.selectedType?.userName})`);
      this.toastVisible.set(true);
    });
  }

  deleteUser(type?: UserModel) {
    if (!type) return;
    this.http.deleteData(`Account/${type.id}`,).subscribe(() => {
      this.Users = this.Users.filter(t => t.id !== type.id);
      this.showDeleteModal = false;
      this.toastMessage.set(`${type.userName} deleted successfully`);
      this.toastVisible.set(true);
    }, (error) => {
      this.toastMessage.set(`An error occured during delete (${type.userName})`);
      this.toastVisible.set(true);
    });
  }
  onVisibleChange(visible: boolean) {
    this.showDeleteModal = false;
    this.toastVisible.set(visible);
    if (!visible) this.percentage.set(0);
  }

  onTimerChange(value: number) {
    this.percentage.set(value * 25);
  }

  showUserRoles() {
    alert("Feature coming soon!");
  }

  public visible = false;
  reoles?: any[];

  toggleLiveDemo(type: UserModel | null) {
    console.log(type);
    this.visible = !this.visible;
    this.reoles = type?.roles;
  }

  handleLiveDemoChange(event: any) {
    this.visible = event;
  }

}
