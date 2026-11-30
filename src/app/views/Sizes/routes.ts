import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    data: {
      title: 'Sizes'
    },
    children: [
      {
        path: '',
        loadComponent: () => import('./Show-Sizes/Show-sizes').then(m => m.ShowSizesComponent),
        data: {
          title: 'Show'
        }
      },
      {
        path: 'add-size',
        loadComponent: () => import('./Add-Size/Add-size').then(m => m.AddSizeComponent),
        data: {
          title: 'Add'
        }
      },
    ]
  }
];
