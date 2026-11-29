import { galleryImages } from "./homeContent.js";

export const galleryCategories = [
  { slug: "all", name: "All" },
  { slug: "labels-stickers", name: "Labels & stickers" },
  { slug: "race-event-numbers", name: "Race event printing" },
  { slug: "trophies", name: "Awards & trophies" },
  { slug: "laser-cut-products", name: "Laser cutting" },
];

const galleryDetails = [
  {
    category: "labels-stickers",
    categoryName: "Labels & stickers",
    description: "Custom vinyl stickers made for products, events and everyday use.",
    productSlug: "custom-stickers",
  },
  {
    category: "race-event-numbers",
    categoryName: "Race event printing",
    description: "Personalised race bibs and event numbers for your next event.",
    productSlug: "race-event-numbers",
  },
  {
    category: "trophies",
    categoryName: "Awards & trophies",
    description: "Personalised awards made to recognise every achievement.",
    productSlug: "custom-trophies",
  },
  {
    category: "laser-cut-products",
    categoryName: "Laser cutting",
    description: "Precision laser-cut products made to your requirements.",
    productSlug: "laser-cut-products",
  },
];

export const galleryItems = galleryImages.map((image, index) => ({
  ...image,
  ...galleryDetails[index],
}));
