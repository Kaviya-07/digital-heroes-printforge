import {
  supabaseAdmin,
} from "../config/supabase.js";

import ApiError from "../utils/ApiError.js";

export async function retrieveAdminDashboard() {
  const { data, error } = await supabaseAdmin.rpc(
    "get_admin_dashboard"
  );

  if (error) {
    console.error(
      "Admin dashboard query failed:",
      error.message
    );

    throw new ApiError(
      500,
      "Unable to retrieve dashboard analytics."
    );
  }

  return data;
}