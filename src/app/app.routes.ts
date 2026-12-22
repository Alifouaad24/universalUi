import { Routes } from '@angular/router';
import { DashboardComponent } from './views/dashboard/dashboard.component';
import { AuthGuard } from './auth.guard';
import { ShippingMasterLandingComponent } from './views/Shipping-master/landing.component';
import { ShippingMasterAddOrderComponent } from './views/Shipping-master/add-order.component';
import { ShippingMasterOrdersHistoryComponent } from './views/Shipping-master/orders-history.component';
import { SettingsComponent } from './views/settings/settings.component';
import { BasketPricingComponent } from './views/angular-order-flow/order-flow/pages/basket-pricing/basket-pricing.component';
import { CreateOrderComponent } from './views/angular-order-flow/order-flow/pages/create-order/create-order.component';
import { OrderReviewComponent } from './views/angular-order-flow/order-flow/pages/order-review/order-review.component';
import { FinancialHomeComponent } from './views/Financial/Financial-Home/Financial-Home';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./views/main-page/main-page.component').then(m => m.ApxLandingComponent),
  },
  {
    path: 'login',
    loadComponent: () => import('./views/pages/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'Home',
    loadComponent: () => import('./layout').then(m => m.DefaultLayoutComponent),
    canActivate: [AuthGuard],
    data: {
      title: 'Home'
    },
    children: [
      {
        path: 'finencial',
        component: FinancialHomeComponent
      },
      {
        path: 'dashboard',
        loadChildren: () => import('./views/dashboard/routes').then((m) => m.routes)
      },
      {
        path: 'business',
        loadChildren: () => import('./views/Bussenesses/routes').then((m) => m.routes)
      },
      {
        path: 'suppliers-services',
        loadChildren: () => import('./views/SuppliersService/routes').then((m) => m.routes)
      },
      {
        path: 'consumer-businesses',
        loadChildren: () => import('./views/consumerBusiness/routes').then((m) => m.routes)
      },
      {
        path: 'multimedia',
        loadChildren: () => import('./views/Multimedia/routes').then((m) => m.routes)
      },

      {
        path: 'roles',
        loadChildren: () => import('./views/Roles/routes').then((m) => m.routes)
      },
      {
        path: 'shipping-lists',
        loadChildren: () => import('./views/Shipping-Lists/routes').then((m) => m.routes)
      },
      {
        path: 'finantial-items',
        loadChildren: () => import('./views/Finantials/routes').then((m) => m.routes)
      },
      {
        path: 'financial',
        loadChildren: () => import('./views/Financial/routes').then((m) => m.routes)
      },
      {
        path: 'logistic',
        loadChildren: () => import('./views/Logistics/routes').then((m) => m.routes)
      },
      {
        path: 'suppliers',
        loadChildren: () => import('./views/Suppliers/routes').then((m) => m.routes)
      },
      {
        path: 'album',
        loadChildren: () => import('./views/Album/routes').then((m) => m.routes)
      },
      {
        path: 'systems',
        loadChildren: () => import('./views/Systems/routes').then((m) => m.routes)
      },
      {
        path: 'customers',
        loadChildren: () => import('./views/Customers/routes').then((m) => m.routes)
      },
      {
        path: 'size',
        loadChildren: () => import('./views/Sizes/routes').then((m) => m.routes)
      },
      {
        path: 'categories',
        loadChildren: () => import('./views/Categories/routes').then((m) => m.routes)
      },
      {
        path: 'sizes',
        loadChildren: () => import('./views/Sizes/routes').then((m) => m.routes)
      },
      {
        path: 'inventory',
        loadChildren: () => import('./views/Inventory/routes').then((m) => m.routes)
      },
      {
        path: 'products',
        loadChildren: () => import('./views/Under-Proccess-Items/routes').then((m) => m.routes)
      },
      {
        path: 'users',
        loadChildren: () => import('./views/Users/routes').then((m) => m.routes)
      },
      {
        path: 'scraper',
        loadChildren: () => import('./views/Scraper/routes').then((m) => m.routes)
      },
      {
        path: 'crm',
        loadChildren: () => import('./views/crm/routes').then((m) => m.routes)
      },
      {
        path: 'features',
        loadChildren: () => import('./views/Features/routes').then((m) => m.routes)
      },
      {
        path: 'causes',
        loadChildren: () => import('./views/Causes/routes').then((m) => m.routes)
      },
      {
        path: 'business-types',
        loadChildren: () => import('./views/BusinessType/routes').then((m) => m.routes)
      },
      {
        path: 'publish',
        loadChildren: () => import('./views/InventoryToPublish/routes').then((m) => m.routes)
      },
      {
        path: 'web-hosting',
        loadChildren: () => import('./views/WebHosting/routes').then((m) => m.routes)
      },
      {
        path: 'shipping-taaref',
        loadChildren: () => import('./views/shipping taarefs/routes').then((m) => m.routes)
      },
      {
        path: 'inventory-list',
        loadChildren: () => import('./views/ComplatedInventory/routes').then((m) => m.routes)
      },
      {
        path: 'under-procces-products',
        loadChildren: () => import('./views/Under-Proccess-Items/routes').then((m) => m.routes)
      },
      {
        path: 'active-list',
        loadChildren: () => import('./views/ActiveList/routes').then((m) => m.routes)
      },
      {
        path: 'pre-order',
        loadChildren: () => import('./views/Suppliers/routes').then((m) => m.routes)
      },
      {
        path: 'platforms',
        loadChildren: () => import('./views/Platforms/routes').then((m) => m.routes)
      },
      {
        path: 'allAddresses',
        loadChildren: () => import('./views/Addresses/routes').then((m) => m.routes)
      },
      {
        path: 'tech-info',
        loadChildren: () => import('./views/TechInfo/routes').then((m) => m.routes)
      },
      {
        path: 'countries',
        loadChildren: () => import('./views/countries/routes').then((m) => m.routes)
      },
      {
        path: 'services',
        loadChildren: () => import('./views/Services/routes').then((m) => m.routes)
      },


      {
        path: 'settings',
        component: SettingsComponent
      },
      {
        path: 'activities',
        loadChildren: () => import('./views/Activities/routes').then((m) => m.routes)
      },
      {
        path: 'base',
        loadChildren: () => import('./views/base/routes').then((m) => m.routes)
      },
      {
        path: 'buttons',
        loadChildren: () => import('./views/BusinessType/routes').then((m) => m.routes)
      },
      {
        path: 'forms',
        loadChildren: () => import('./views/forms/routes').then((m) => m.routes)
      },
      {
        path: 'icons',
        loadChildren: () => import('./views/icons/routes').then((m) => m.routes)
      },
      {
        path: 'notifications',
        loadChildren: () => import('./views/notifications/routes').then((m) => m.routes)
      },
      {
        path: 'widgets',
        loadChildren: () => import('./views/widgets/routes').then((m) => m.routes)
      },
      {
        path: 'charts',
        loadChildren: () => import('./views/charts/routes').then((m) => m.routes)
      },
      {
        path: 'pages',
        loadChildren: () => import('./views/pages/routes').then((m) => m.routes)
      }
    ]
  },
  {
    path: '404',
    loadComponent: () => import('./views/pages/page404/page404.component').then(m => m.Page404Component),
    data: {
      title: 'Page 404'
    }
  },
  {
    path: 'privacy-policy',
    loadComponent: () => import('./privacy-policy/privacy-policy/privacy-policy.component').then(m => m.PrivacyPolicyComponent),
    data: {
      title: 'Page 404'
    }
  },
  {
    path: 'support',
    loadComponent: () => import('./shipping master privacy/privacy-policy/privacy-policy.component').then(m => m.ShippingPrivacyPolicyComponent),
    data: {
      title: 'Page 404'
    }
  },
  {
    path: 'zmcIntegration',
    loadComponent: () => import('./zmc-customers/zmc-customers.component').then(m => m.ZmcCustomersComponent),
    data: {
      title: 'Page 404'
    }
  },
  {
    path: '500',
    loadComponent: () => import('./views/pages/page500/page500.component').then(m => m.Page500Component),
    data: {
      title: 'Page 500'
    }
  },
  {
    path: 'login',
    loadComponent: () => import('./views/pages/login/login.component').then(m => m.LoginComponent),
    data: {
      title: 'Login Page'
    }
  },
  {
    path: 'register',
    loadComponent: () => import('./views/pages/register/register.component').then(m => m.RegisterComponent),
    data: {
      title: 'Register Page'
    }
  },
  {
    path: 'shipping-master',
    component: ShippingMasterLandingComponent,
  },
  { path: 'shipping-master/add', component: ShippingMasterAddOrderComponent },
  { path: 'shipping-master/orders', component: ShippingMasterOrdersHistoryComponent },

  { path: '**', redirectTo: 'dashboard' },

  {
    path: 'cart-pricing',
    component: BasketPricingComponent
  },
  {
    path: 'create-order',
    component: CreateOrderComponent
  },
  {
    path: 'review-order',
    component: OrderReviewComponent
  },
];
