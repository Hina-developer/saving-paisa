// routes/investmentRoutes.js
import express from 'express';
import multer from 'multer';
import {
  submitPaymentProof,
  approveInvestment,
  rejectInvestment,
  getPendingInvestments,
  generateInvestmentToken,
  getUserInvestmentStatus,
  markInvestmentNotified,
} from '../controllers/investmentController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});

const upload = multer({ storage });

router.post('/submit', protect, upload.single('screenshot'), submitPaymentProof);
router.get('/approve', approveInvestment);
router.get('/reject', rejectInvestment);
router.get('/pending', protect, admin, getPendingInvestments);
router.post('/generate-token', protect, admin, generateInvestmentToken);
router.get('/status', protect, getUserInvestmentStatus);
router.post('/mark-notified', protect, markInvestmentNotified);

export default router;