import multer from "multer";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === "application/pdf";
  const isPdfExt = file.originalname?.toLowerCase().endsWith(".pdf");

  if (isPdfMime || isPdfExt) {
    cb(null, true);
  } else {
    const error = new Error("Only PDF files are allowed.");
    error.statusCode = 400;
    cb(error, false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});
