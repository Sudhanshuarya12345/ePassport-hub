const validateRequest = (schema, source = "body") => (req, _res, next) => {
  const data = req[source];
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    allowUnknown: false,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map((d) => d.message).join("; ");
    return next({ statusCode: 400, message });
  }

  req[source] = value;
  return next();
};

export default validateRequest;
