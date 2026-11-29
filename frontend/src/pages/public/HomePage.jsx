
import {
  useState,
  useEffect,
} from "react";

import HeroSection from
  "../../home/HeroSection.jsx";

import BenefitsBar from
  "../../home/BenefitsBar.jsx";

import DivisionSection from
  "../../home/DivisionSection.jsx";

import FeaturedProducts from
  "../../home/FeaturedProducts.jsx";

import HowItWorks from
  "../../home/HowItWorks.jsx";

import DesignPromotion from
  "../../home/DesignPromotion.jsx";

import GalleryPreview from
  "../../home/GalleryPreview.jsx";

import FAQSection from
  "../../home/FAQSection.jsx";

import {
  getDivisions,
  getFeaturedProducts,
} from "../../services/product.service";

export default function HomePage() {

  const [divisions, setDivisions] =
    useState([]);

  const [products, setProducts] =
    useState([]);

  const [divisionLoading, setDivisionLoading] =
    useState(true);

  const [productLoading, setProductLoading] =
    useState(true);

  const [divisionError, setDivisionError] =
    useState("");

  const [productError, setProductError] =
    useState("");

  const [divisionRetry, setDivisionRetry] =
    useState(0);

  const [productRetry, setProductRetry] =
    useState(0);

  // =====================================
  // LOAD PRODUCT DIVISIONS
  // =====================================

  useEffect(() => {

    let active = true;

    const loadDivisions = async () => {

      setDivisionLoading(true);
      setDivisionError("");

      try {

        const data = await getDivisions();

        if (active) {
          setDivisions(data);
        }

      } catch {

        if (active) {

          setDivisionError(
            "Product divisions are temporarily unavailable. Please try again."
          );

        }

      } finally {

        if (active) {
          setDivisionLoading(false);
        }

      }

    };

    loadDivisions();

    return () => {
      active = false;
    };

  }, [divisionRetry]);

  // =====================================
  // LOAD FEATURED PRODUCTS
  // =====================================

  useEffect(() => {

    let active = true;

    const loadProducts = async () => {

      setProductLoading(true);
      setProductError("");

      try {

        const data =
          await getFeaturedProducts();

        if (active) {
          setProducts(data);
        }

      } catch {

        if (active) {

          setProductError(
            "Featured products are temporarily unavailable. Please try again."
          );

        }

      } finally {

        if (active) {
          setProductLoading(false);
        }

      }

    };

    loadProducts();

    return () => {
      active = false;
    };

  }, [productRetry]);

  // =====================================
  // PAGE CONTENT
  // =====================================

  return (
    <>

      <HeroSection />

      <BenefitsBar />

      <DivisionSection
        divisions={divisions}
        loading={divisionLoading}
        error={divisionError}
        onRetry={() =>
          setDivisionRetry(value => value + 1)
        }
      />

      <FeaturedProducts
        products={products}
        loading={productLoading}
        error={productError}
        onRetry={() =>
          setProductRetry(value => value + 1)
        }
      />

      <HowItWorks />

      <DesignPromotion />

      <GalleryPreview />

      <FAQSection />

    </>
  );
}
