
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import ProductImage from
  "../components/common/ProductImage.jsx";

import SectionHeading from "./SectionHeading";

import { getPublicGallery } from "../services/templateGallery.service";

export default function GalleryPreview() {
  const [galleryImages, setGalleryImages] = useState([]);
  useEffect(() => {
    let active = true;
    getPublicGallery({ page: 1, limit: 4 }).then(result => {
      if (active) setGalleryImages((result.items || []).map(item => ({ id: item.id, title: item.title, image: item.image_url, alt: item.alt_text })));
    }).catch(() => { if (active) setGalleryImages([]); });
    return () => { active = false; };
  }, []);

  if (!galleryImages.length) return null;
  return (
    <section className="border-y border-line bg-white">

      <div className="page-container py-12 lg:py-16">

        <SectionHeading
          eyebrow="Creative inspiration"
          title="Printing possibilities"
          description="Explore examples of personalised printing and custom product designs."
          action={
            <Link
              to="/gallery"
              className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-accent"
            >
              Explore gallery
              <ArrowRight size={17} />
            </Link>
          }
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

          {galleryImages.map(item => (

            <Link
              key={item.id}
              to="/gallery"
              className="group relative overflow-hidden rounded-xl"
            >

              <ProductImage
                src={item.image}
                alt={item.alt}
                className="aspect-square"
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-10">

                <p className="text-sm font-medium text-white">
                  {item.title}
                </p>

              </div>

            </Link>

          ))}

        </div>

      </div>

    </section>
  );
}
