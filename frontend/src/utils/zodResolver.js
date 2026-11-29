export const zodResolver = schema => async values => {
  const result = await schema.safeParseAsync(values);

  if (result.success) {
    return { values: result.data, errors: {} };
  }

  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".");
    if (!field || errors[field]) continue;
    errors[field] = {
      type: issue.code || "validation",
      message: issue.message,
    };
  }

  return { values: {}, errors };
};
