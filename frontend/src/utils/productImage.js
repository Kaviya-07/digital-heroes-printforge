const divisionImages = {
  "labels-stickers":
    "/images/divisions/labels-stickers.webp",

  "race-event-numbers":
    "/images/divisions/race-event-numbers.webp",

  "mtb-boards":
    "/images/divisions/mtb-boards.webp",

  stamps:
    "/images/divisions/stamps.webp",

  trophies:
    "/images/divisions/trophies.webp",

  "laser-cut-products":
    "/images/divisions/laser-cut-products.webp",
};

export function getProductDivision(product) {
  return (
    product.categories?.divisions ||
    product.category?.division ||
    product.division ||
    null
  );
}

export function getProductImage(product) {
  const division = getProductDivision(product);

  return (
    product.image_url ||
    division?.image_url ||
    divisionImages[division?.slug] ||
    "/images/home/hero.webp"
  );
}

export function getDivisionImage(slug) {
  return (
    divisionImages[slug] ||
    "/images/home/hero.webp"
  );
}