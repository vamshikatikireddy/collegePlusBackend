const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  if (err && err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0];
    const fieldLabel =
      duplicateField === "studentRollNumber"
        ? "Student roll number"
        : duplicateField || "Field";
    return res.status(400).json({
      message: `${fieldLabel} already exists`,
      stack: process.env.NODE_ENV === "production" ? null : err.stack,
    });
  }

  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: err.message || 'Something went wrong',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

module.exports = {
  notFound,
  errorHandler,
};
