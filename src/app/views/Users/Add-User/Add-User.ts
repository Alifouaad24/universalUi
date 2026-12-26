import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, RowComponent, SpinnerComponent, SpinnerModule } from '@coreui/angular';
import { IconDirective } from '@coreui/icons-angular';
import { HttpConnectService } from '../../../Services/http-connect.service';
import { RloeModel } from '../../../Models/RloeModel';
import { BusinessModel } from '../../../Models/Business/BusinessModel';
import { UserModel } from '../../../Models/UserModel';
import { CustomerModel } from '../../../Models/CustomerModel';
import { Country } from '../../../Models/CountryModel';
import { CustomerBusenessModel } from '../../../Models/customerBusiness';
@Component({
  selector: 'app-buttons',
  templateUrl: './Add-User.html',
  imports: [RowComponent, ColComponent,
    CardComponent, CardHeaderComponent, SpinnerComponent, SpinnerModule,
    CardBodyComponent, CommonModule, FormsModule, RouterOutlet,
    ButtonDirective, IconDirective, RouterLink,
  ]
})
export class AddEditUserComponent implements OnInit {
  userName: string = ' ';
  Email: string = '';
  message: string = '';
  BusinessId: number = 0;
  loading: boolean = false
  Roles?: RloeModel[]
  selectedRoleId: string[] = [];
  loadingRoles = true;
  createdPassword: string = '';
  Businesses?: BusinessModel[]
  selectedBusinessId: number[] = [];
  loadingBusiness = true;
  userToEdit?: UserModel;
  userIdToEdit?: string;
  Users: CustomerModel[] = [];
  userId?: number;
  isLoading: boolean = false;

  constructor(private http: HttpConnectService, private router: Router, private route: ActivatedRoute,
    private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    
    var BusinessId = localStorage.getItem('businessId');
    console.log(BusinessId);
    this.BusinessId = BusinessId ? parseInt(BusinessId) : 0;
    this.route.queryParamMap.subscribe(params => {
      const userFromQuery = params.get('user');
      if (userFromQuery) {
        this.userToEdit = JSON.parse(userFromQuery);
        console.log(this.userToEdit)
        this.userIdToEdit = this.userToEdit!.id;
        this.userName = this.userToEdit!.userName;
        this.Email = this.userToEdit!.email;
        this.userId = this.userToEdit!.customerId;
        this.selectedRoleId = this.userToEdit!.roles!.map(role => role);
        this.selectedBusinessId = this.userToEdit!.businesses!.map(business => business.business_id);
      }
    });
    this.getAllCustomers()
    this.getAlRless()
    this.http.getAllData('Business').subscribe(res => {
      this.loadingBusiness = true;
      console.log(res)
      this.Businesses = (res as any[]).map(el => new BusinessModel({
        business_id: el.business_id,
        business_name: el.business_name,
      }))
      this.loadingBusiness = false;
      this.cdr.detectChanges()
    }, (error) => {
      this.loadingBusiness = false;
      console.error(error)
      this.cdr.detectChanges()


    })
  }


  getAllCustomers() {
    this.isLoading = true;
    this.http.getAllData(`Customers/${this.BusinessId}`).subscribe(

      (res: any) => {
        console.log(res);
        this.Users = (res as any[]).map(
          item =>
            new CustomerModel({
              GlobalCustomerId: item.globalCustomerId,
              CustomerCode: item.customerCode,
              CustomerName: item.customerName,
              CustomerEmail: item.customerEmail,
              CustomerMobile: item.customerMobile,
              CustomerImage: item.customerImage,
              Country_id: item.countryId,
              Country: new Country({
                countryId: item.country?.countryId,
                name: item.country?.name,
                insert_on: item.country?.insert_on,
                insert_by: item.country?.insert_by,
                visible: item.country?.visible,
              }),

              AddressId: item.addressId,

              Address: item.address,

              Buseness_Customer: (item.buseness_Customers || []).map(
                (b: any) =>
                  new CustomerBusenessModel({
                    buseness_CustomerId: b.buseness_CustomerId,
                    globalCustomerId: b.globalCustomerId,
                    business_id: b.business_id,
                    isOwner: b.isOwner,
                  })
              ),
            })
        );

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



  getAlRless() {
    this.loadingRoles = true;
    this.http.getAllData('Account/getAllRoles').subscribe(res => {
      this.loadingRoles = false;
      this.Roles = (res as RloeModel[]).map((el) => new RloeModel({
        id: el.id,
        name: el.name,

      }))
      this.cdr.detectChanges()
    }, (error) => {
      this.cdr.detectChanges()
      this.loadingRoles = false
      console.error(error)
    })
  }

  addUser() {
    this.loading = true
    if (!this.userName && !this.Email) {
      this.message = 'Please enter Service description';
      this.loading = false
      return;
    }


    const payLoad = {
      "userName": this.userName?.replace(' ', '-'),
      "email": this.Email,
      "roles": this.selectedRoleId,
      "customerId": this.userId,
      "businessIds": this.selectedBusinessId
    }
    console.log(payLoad)

    if (!this.userIdToEdit) {
      this.http.posteData('Account/AddUsers', payLoad).subscribe(res => {
        this.router.navigate(['Home/users'])
        this.createdPassword = res.password
        this.loading = false
        alert(`User password: ${this.createdPassword}`)

      }, (error) => {
        console.error(error)
        this.loading = false
      })
    } else {
      this.http.putData(`Account/updateUser/${this.userIdToEdit}`, payLoad).subscribe(res => {
        this.router.navigate(['Home/users'])
        this.loading = false

      }, (error) => {
        console.error(error)
        this.loading = false
      })
    }
  }

  AddRemoveRole(id: string) {
    const index = this.selectedRoleId.indexOf(id);

    if (index > -1) {
      this.selectedRoleId.splice(index, 1);
    } else {
      this.selectedRoleId.push(id);
    }
  }

  AddRemoveBusiness(id: number) {
    const index = this.selectedBusinessId.indexOf(id);

    if (index > -1) {
      this.selectedBusinessId.splice(index, 1);
    } else {
      this.selectedBusinessId.push(id);
    }
  }
}
