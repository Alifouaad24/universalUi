import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    data: {
      title: 'Financial'
    },
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./Financial-Home/Financial-Home').then(m => m.FinancialHomeComponent)
      },
      {
        path: 'box',
        loadComponent: () => import('./Show-Boxes/Show-Boxes').then(m => m.ShowFinancialBoxesComponent),
        data: {
          title: 'Financial box'
        }
      },
      {
        path: 'box/add',
        loadComponent: () => import('./Add-Box/Add-Box').then(m => m.AddEditFinancialBoxComponent),
        data: {
          title: 'Add entry'
        }
      },
      {
        path: 'box/edit/:id',
        loadComponent: () => import('./Add-Box/Add-Box').then(m => m.AddEditFinancialBoxComponent),
        data: {
          title: 'Edit entry'
        }
      },
      {
        path: 'clauses',
        loadComponent: () => import('./Show-Clauses/Show-Clauses').then(m => m.ShowFinancialClausesComponent),
        data: {
          title: 'Financial clauses'
        }
      },
      {
        path: 'clauses/add',
        loadComponent: () => import('./Add-Clause/Add-Clause').then(m => m.AddEditFinancialClauseComponent),
        data: {
          title: 'Add clause'
        }
      },
      {
        path: 'clauses/edit/:id',
        loadComponent: () => import('./Add-Clause/Add-Clause').then(m => m.AddEditFinancialClauseComponent),
        data: {
          title: 'Edit clause'
        }
      },
    ]
  }
];
