import multer from "multer";
import { HttpError } from "../lib/errors";

export const MAX_FILE_MB = 8;
export const MAX_REFERENCES = 3;

// Arquivos ficam em memória só até o sharp processar e gravar em disco.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: MAX_REFERENCES, fields: 20 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new HttpError(400, "Envie apenas arquivos de imagem."));
    }
    cb(null, true);
  },
});

export const uploadSingleImage = upload.single("image");
export const uploadReferences = upload.array("references", MAX_REFERENCES);
