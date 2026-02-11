// backend/middleware/uploadMiddleware.js

import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function: Ensure directory exists
const ensureDirExists = (dirPath) => {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
};

// Helper function: Check file type (now includes PDF for KYC)
const checkFileType = (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|pdf/; // PDF added
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('Error: Only images (jpeg, png, gif) and PDF files are allowed!'));
    }
};

// Helper function: Create storage engine for different subfolders
const createStorageEngine = (subfolder) => {
    return multer.diskStorage({
        destination: (req, file, cb) => {
            const uploadPath = path.resolve(__dirname, `../../public/uploads/${subfolder}`);
            ensureDirExists(uploadPath);
            cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            const cleanSubfolder = subfolder.replace(/\//g, '-'); // Subfolder slashes replaced
            cb(null, `${cleanSubfolder}-${uniqueSuffix}${path.extname(file.originalname)}`);
        }
    });
};

// Exported uploader instances
export const newsUpload = multer({ storage: createStorageEngine('news'), fileFilter: checkFileType });
export const gatewayUpload = multer({ storage: createStorageEngine('gateways'), fileFilter: checkFileType });
export const avatarUpload = multer({ storage: createStorageEngine('avatars'), fileFilter: checkFileType });
export const kycUpload = multer({ storage: createStorageEngine('kyc'), fileFilter: checkFileType }); // New KYC uploader
