import {
  getTemplateById,
  insertDesign,
  getCustomerDesigns,
  getOwnedDesign,
  updateOwnedDesign,
  getDesignVersions,
  insertDesignVersion,
} from "../repositories/design.repository.js";

import {
  getProductConfiguration,
} from "../repositories/product.repository.js";

import ApiError from "../utils/ApiError.js";

export const createCustomerDesign = async (
  userId,
  input
) => {
  const product = await getProductConfiguration(
    input.productId
  );

  if (
    input.designMethod === "editor" &&
    !product.supports_custom_design
  ) {
    throw new ApiError(
      400,
      "Custom design is not supported"
    );
  }

  if (
    input.designMethod === "upload" &&
    !product.supports_artwork_upload
  ) {
    throw new ApiError(
      400,
      "Artwork upload is not supported"
    );
  }

  if (
    input.designMethod === "template" &&
    !input.templateId
  ) {
    throw new ApiError(
      400,
      "Template is required"
    );
  }

  if (input.templateId) {
    const template = await getTemplateById(
      input.templateId
    );

    if (template.product_id !== product.id) {
      throw new ApiError(
        400,
        "Template does not belong to this product"
      );
    }
  }

  return insertDesign({
    user_id: userId,
    product_id: input.productId,
    template_id: input.templateId ?? null,
    name: input.name,
    design_method: input.designMethod,
    status: "draft",
  });
};

export const listCustomerDesigns = async userId => {
  return getCustomerDesigns(userId);
};

export const retrieveCustomerDesign = async (
  userId,
  designId
) => {
  const design = await getOwnedDesign(
    designId,
    userId
  );

  const versions = await getDesignVersions(
    designId
  );

  return {
    ...design,
    versions,
  };
};

export const editCustomerDesign = async (
  userId,
  designId,
  input
) => {
  await getOwnedDesign(designId, userId);

  const updates = {};

  if (input.name !== undefined) {
    updates.name = input.name;
  }

  if (input.isFavourite !== undefined) {
    updates.is_favourite = input.isFavourite;
  }

  if (input.status !== undefined) {
    updates.status = input.status;
  }

  return updateOwnedDesign(
    designId,
    userId,
    updates
  );
};

export const saveDesignVersion = async (
  userId,
  designId,
  input
) => {
  await getOwnedDesign(designId, userId);

  return insertDesignVersion({
    p_user_id: userId,
    p_design_id: designId,
    p_width_mm: input.widthMm,
    p_height_mm: input.heightMm,
    p_editor_json: input.editorJson,
    p_product_configuration:
      input.productConfiguration,
    p_artwork_ids: input.artworkIds,
    p_version_notes: input.versionNotes ?? null,
  });
};

export const archiveCustomerDesign = async (
  userId,
  designId
) => {
  await getOwnedDesign(designId, userId);

  return updateOwnedDesign(
    designId,
    userId,
    {
      status: "archived",
    }
  );
};