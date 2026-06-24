import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../shared/layouts/MainLayout';
import AuthLayout from '../shared/layouts/AuthLayout';
import MenuPage from '../modules/menu/pages/MenuPage';
import POSScreen from '../modules/orders/pages/POSScreen';
import KitchenScreen from '../modules/orders/pages/KitchenScreen';
import StaffList from '../modules/staff/pages/StaffList';
import EmployeeProfile from '../modules/staff/pages/EmployeeProfile';
import FinanceDashboard from '../modules/finance/pages/FinanceDashboard';
import ExpensesPage from '../modules/finance/pages/ExpensesPage';
import PaymentsPage from '../modules/finance/pages/PaymentsPage';
import PLReportPage from '../modules/finance/pages/PLReportPage';
import SalaryPage from '../modules/finance/pages/SalaryPage';
import AnalyticsDashboard from '../modules/analytics/pages/AnalyticsDashboard';
import ProtectedRoute from './ProtectedRoute';
import RoleHome from './RoleHome';
import LoginPage from '../modules/staff/pages/LoginPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <AuthLayout />,
    children: [{ index: true, element: <LoginPage /> }],
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <RoleHome /> },
      { 
        path: 'menu', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager', 'waiter', 'cashier']}>
            <MenuPage />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'pos', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager', 'waiter', 'cashier']}>
            <POSScreen />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'kitchen', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager', 'cook']}>
            <KitchenScreen />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'staff', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <StaffList />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'staff/:id', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <EmployeeProfile />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'finance', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <FinanceDashboard />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'finance/expenses', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <ExpensesPage />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'finance/payments', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager', 'cashier']}>
            <PaymentsPage />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'finance/pl', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <PLReportPage />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'finance/salary', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <SalaryPage />
          </ProtectedRoute>
        ) 
      },
      { 
        path: 'analytics', 
        element: (
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <AnalyticsDashboard />
          </ProtectedRoute>
        ) 
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
