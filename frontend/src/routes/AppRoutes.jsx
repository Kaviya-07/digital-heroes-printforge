import { Routes, Route } from "react-router-dom";

// LAYOUTS

import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";
import AccountLayout from "../layouts/AccountLayout";

// PUBLIC PAGES

import HomePage from "../pages/public/HomePage";
import ProductsPage from "../pages/public/ProductsPage";
import ProductDetailsPage from "../pages/public/ProductDetailsPage";
import GalleryPage from "../pages/public/GalleryPage";

// AUTHENTICATION

import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";

// SHOPPING

import ArtworkEditorPage from "../pages/customer/ArtworkEditorPage";
import CartPage from "../pages/customer/CartPage";
import CheckoutPage from "../pages/customer/CheckoutPage";
import PaymentSuccessPage from "../pages/customer/PaymentSuccessPage";
import PaymentCancelPage from "../pages/customer/PaymentCancelPage";

// CUSTOMER ACCOUNT

import AccountDashboardPage from "../pages/customer/AccountDashboardPage";
import OrdersPage from "../pages/customer/OrdersPage";
import OrderDetailsPage from "../pages/customer/OrderDetailsPage";
import SavedDesignsPage from "../pages/customer/SavedDesignsPage";
import QuotesPage from "../pages/customer/QuotesPage";
import InvoicesPage from "../pages/customer/InvoicesPage";
import ProfilePage from "../pages/customer/ProfilePage";
import AddressesPage from "../pages/customer/AddressesPage";

// PROOF AND VARIABLE DATA

import ProofApprovalPage from "../pages/customer/ProofApprovalPage";
import VariableDataPage from "../pages/customer/VariableDataPage";

// ADMIN PAGES

import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminOrdersPage from "../pages/admin/AdminOrdersPage";
import AdminOrderDetailsPage from "../pages/admin/AdminOrderDetailsPage";
import AdminProductsPage from "../pages/admin/AdminProductsPage";
import AdminDivisionsPage from "../pages/admin/AdminDivisionsPage";
import AdminProductConfigurationPage from "../pages/admin/AdminProductConfigurationPage";
import AdminPricingPage from "../pages/admin/AdminPricingPage";
import AdminTemplatesPage from "../pages/admin/AdminTemplatesPage";
import AdminTemplateEditorPage from "../pages/admin/AdminTemplateEditorPage";
import AdminGalleryPage from "../pages/admin/AdminGalleryPage";
import AdminCustomersPage from "../pages/admin/AdminCustomersPage";
import AdminCustomerDetailsPage from "../pages/admin/AdminCustomerDetailsPage";
import AdminQuotesPage from "../pages/admin/AdminQuotesPage";
import AdminQuoteDetailsPage from "../pages/admin/AdminQuoteDetailsPage";
import AdminProofsPage from "../pages/admin/AdminProofsPage";
import AdminProofDetailsPage from "../pages/admin/AdminProofDetailsPage";
import AdminVariableDataPage from "../pages/admin/AdminVariableDataPage";
import AdminVariableDataDetailsPage from "../pages/admin/AdminVariableDataDetailsPage";
import AdminProductionPage from "../pages/admin/AdminProductionPage";
import AdminProductionDetailsPage from "../pages/admin/AdminProductionDetailsPage";

// COMMON PAGES

import PlaceholderPage from "../pages/PlaceholderPage";
import NotFound from "../pages/NotFound";

// ROUTE GUARDS

import RequireAuth from "./RequireAuth";
import GuestRoute from "./GuestRoute";

export default function AppRoutes() {
  return (
    <Routes>

      {/* PUBLIC WEBSITE */}

      <Route element={<MainLayout />}>

        <Route index element={<HomePage />} />

        <Route
          path="products"
          element={<ProductsPage />}
        />

        <Route
          path="products/:slug"
          element={<ProductDetailsPage />}
        />

        <Route
          path="gallery"
          element={<GalleryPage />}
        />

        <Route
          path="about"
          element={
            <PlaceholderPage title="About Us" />
          }
        />

        <Route
          path="contact"
          element={
            <PlaceholderPage title="Contact Us" />
          }
        />

        <Route
          path="privacy"
          element={
            <PlaceholderPage title="Privacy Policy" />
          }
        />

        <Route
          path="terms"
          element={
            <PlaceholderPage title="Terms & Conditions" />
          }
        />

        {/* CUSTOMER PROTECTED ROUTES */}

        <Route
          element={
            <RequireAuth allowedRoles={["customer"]} />
          }
        >

          <Route
            path="cart"
            element={<CartPage />}
          />

          <Route
            path="checkout"
            element={<CheckoutPage />}
          />

          <Route
            path="checkout/success"
            element={<PaymentSuccessPage />}
          />

          <Route
            path="checkout/cancel"
            element={<PaymentCancelPage />}
          />

          <Route
            path="payment/success"
            element={<PaymentSuccessPage />}
          />

          <Route
            path="payment/cancel"
            element={<PaymentCancelPage />}
          />

          <Route
            path="account"
            element={<AccountLayout />}
          >

            <Route
              index
              element={<AccountDashboardPage />}
            />

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            <Route
              path="orders"
              element={<OrdersPage />}
            />

            <Route
              path="orders/:orderId"
              element={<OrderDetailsPage />}
            />

            <Route
              path="designs"
              element={<SavedDesignsPage />}
            />

            <Route
              path="quotes"
              element={<QuotesPage />}
            />

            <Route
              path="invoices"
              element={<InvoicesPage />}
            />

            <Route
              path="addresses"
              element={<AddressesPage />}
            />

            <Route
              path="proofs/:orderItemId"
              element={<ProofApprovalPage />}
            />

            <Route
              path="variable-data/:orderItemId"
              element={<VariableDataPage />}
            />

          </Route>

        </Route>

      </Route>

      {/* ARTWORK EDITOR */}

      <Route
        element={
          <RequireAuth allowedRoles={["customer"]} />
        }
      >

        <Route
          path="editor/:productId"
          element={<ArtworkEditorPage />}
        />

      </Route>

      {/* AUTHENTICATION */}

      <Route element={<AuthLayout />}>

        <Route element={<GuestRoute />}>

          <Route
            path="login"
            element={<LoginPage />}
          />

          <Route
            path="register"
            element={<RegisterPage />}
          />

          <Route
            path="forgot-password"
            element={
              <PlaceholderPage title="Forgot Password" />
            }
          />

        </Route>

        <Route
          path="reset-password"
          element={
            <PlaceholderPage title="Reset Password" />
          }
        />

        <Route
          path="auth/callback"
          element={
            <PlaceholderPage title="Account Verification" />
          }
        />

      </Route>

      {/* ADMIN PROTECTED ROUTES */}

      <Route
        element={
          <RequireAuth allowedRoles={["admin"]} />
        }
      >

        <Route
          path="admin"
          element={<AdminLayout />}
        >

          <Route
            index
            element={<AdminDashboardPage />}
          />

          <Route
            path="orders"
            element={<AdminOrdersPage />}
          />

          <Route
            path="orders/:orderId"
            element={<AdminOrderDetailsPage />}
          />

          <Route
            path="quotes"
            element={<AdminQuotesPage />}
          />

          <Route
            path="quotes/:quoteId"
            element={<AdminQuoteDetailsPage />}
          />

          <Route
            path="customers"
            element={<AdminCustomersPage />}
          />

          <Route
            path="customers/:customerId"
            element={<AdminCustomerDetailsPage />}
          />

          {/* CATALOGUE MANAGEMENT */}

          <Route
            path="products"
            element={<AdminProductsPage />}
          />

          <Route
            path="products/configuration"
            element={<AdminProductConfigurationPage />}
          />

          <Route
            path="products/pricing"
            element={<AdminPricingPage />}
          />

          <Route
            path="divisions"
            element={<AdminDivisionsPage />}
          />

          <Route
            path="templates"
            element={<AdminTemplatesPage />}
          />

          <Route
            path="templates/new"
            element={<AdminTemplateEditorPage />}
          />

          <Route
            path="templates/:templateId/edit"
            element={<AdminTemplateEditorPage />}
          />

          <Route
            path="gallery"
            element={<AdminGalleryPage />}
          />

          {/* PRODUCTION MANAGEMENT */}

          <Route
            path="proofs"
            element={<AdminProofsPage />}
          />

          <Route
            path="proofs/:orderItemId"
            element={<AdminProofDetailsPage />}
          />

          <Route
            path="variable-data"
            element={<AdminVariableDataPage />}
          />

          <Route path="variable-data/:jobId" element={<AdminVariableDataDetailsPage />} />

          <Route
            path="production"
            element={<AdminProductionPage />}
          />

          <Route path="production/:jobId" element={<AdminProductionDetailsPage />} />

          {/* MANAGEMENT */}

          <Route
            path="reports"
            element={
              <PlaceholderPage title="Reports & Analytics" />
            }
          />

          <Route
            path="archive"
            element={
              <PlaceholderPage title="Archived Orders" />
            }
          />

          <Route
            path="settings"
            element={
              <PlaceholderPage title="Application Settings" />
            }
          />

        </Route>

      </Route>

      <Route
        path="*"
        element={<NotFound />}
      />

    </Routes>
  );
}
