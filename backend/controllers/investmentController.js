// controllers/investmentController.js
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import Investment from '../models/Investment.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const PLANS = {
  500: 400,
  1000: 750,
  2000: 1750,
  5000: 4800,
  10000: 9200,
  20000: 19000,
};

const VALID_AMOUNTS = Object.keys(PLANS).map(Number);

// ========================================
// 1. SUBMIT PAYMENT PROOF
// ========================================
export const submitPaymentProof = async (req, res) => {
  const { amount, transactionId } = req.body;
  const screenshot = req.file?.path;

  try {
    if (!screenshot) return res.status(400).json({ message: 'Screenshot required' });
    if (!VALID_AMOUNTS.includes(+amount)) return res.status(400).json({ message: 'Invalid amount' });
    if (!transactionId) return res.status(400).json({ message: 'Transaction ID required' });

    const investment = new Investment({
      user: req.user._id,
      amount: +amount,
      transactionId,
      screenshot,
      status: 'pending',
      isNotified: false,
    });
    await investment.save();

    const token = jwt.sign({ investmentId: investment._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const approveUrl = `${process.env.BACKEND_URL}/api/investments/approve?token=${token}`;
    const rejectUrl = `${process.env.BACKEND_URL}/api/investments/reject?token=${token}`;
    const screenshotUrl = `${process.env.BASE_URL}/uploads/${screenshot.split('/').pop()}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.ADMIN_EMAIL,
      subject: `New Investment: ${amount} PKR`,
      html: `
        <h2>New Investment Request</h2>
        <p><strong>User:</strong> ${req.user.username}</p>
        <p><strong>Amount:</strong> ${amount} PKR</p>
        <p><strong>Transaction ID:</strong> ${transactionId}</p>
        <p><a href="${screenshotUrl}">View Screenshot</a></p>
        <p>
          <a href="${approveUrl}" style="background:green;color:white;padding:10px;margin:5px;">Approve</a>
          <a href="${rejectUrl}" style="background:red;color:white;padding:10px;margin:5px;">Reject</a>
        </p>
      `,
    };

    await transporter.sendMail(mailOptions);
    res.status(201).json({ message: 'Submitted. Awaiting approval.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ========================================
// 2. APPROVE INVESTMENT (FIXED & EXPORTED)
// ========================================
export const approveInvestment = async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('No token');

  try {
    const { investmentId } = jwt.verify(token, process.env.JWT_SECRET);
    const investment = await Investment.findById(investmentId).populate('user');
    if (!investment || investment.status !== 'pending') return res.status(400).send('Invalid or processed');

    investment.status = 'approved';
    investment.startDate = new Date();
    investment.isNotified = false;
    await investment.save();

    const returnAmount = PLANS[investment.amount] || 0;
    const user = investment.user;
    user.balance += returnAmount;
    user.hasActiveInvestment = true;
    await user.save();

    res.send(`<h1>Approved! +${returnAmount} PKR added.</h1>`);
  } catch (err) {
    res.status(400).send('Invalid token');
  }
};

// ========================================
// 3. REJECT INVESTMENT
// ========================================
export const rejectInvestment = async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('No token');

  try {
    const { investmentId } = jwt.verify(token, process.env.JWT_SECRET);
    const investment = await Investment.findById(investmentId);
    if (!investment || investment.status !== 'pending') return res.status(400).send('Invalid');

    investment.status = 'rejected';
    await investment.save();

    res.send('<h1>Rejected.</h1>');
  } catch (err) {
    res.status(400).send('Invalid token');
  }
};

// ========================================
// 4. GET PENDING
// ========================================
export const getPendingInvestments = async (req, res) => {
  try {
    const pending = await Investment.find({ status: 'pending' }).populate('user', 'username');
    res.json(pending.map(inv => ({
      id: inv._id,
      userId: inv.user._id,
      username: inv.user.username,
      amount: inv.amount,
      transactionId: inv.transactionId,
      screenshot: inv.screenshot,
      date: inv.createdAt,
    })));
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ========================================
// 5. GENERATE TOKEN
// ========================================
export const generateInvestmentToken = async (req, res) => {
  const { investmentId } = req.body;
  try {
    const token = jwt.sign({ investmentId }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ========================================
// 6. GET STATUS (FIXED)
// ========================================
export const getUserInvestmentStatus = async (req, res) => {
  try {
    const userId = req.user._id;
    const inv = await Investment.findOne({ user: userId }).sort({ createdAt: -1 });
    if (!inv) return res.json({ status: 'none', isNotified: true });

    res.json({
      _id: inv._id,
      status: inv.status,
      amount: inv.amount,
      isNotified: inv.isNotified,
    });
  } catch (err) {
    console.error('Status error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ========================================
// 7. MARK NOTIFIED
// ========================================
export const markInvestmentNotified = async (req, res) => {
  const { investmentId } = req.body;
  try {
    if (!mongoose.Types.ObjectId.isValid(investmentId)) {
      return res.status(400).json({ message: 'Invalid ID' });
    }

    const inv = await Investment.findById(investmentId);
    if (!inv || inv.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    inv.isNotified = true;
    await inv.save();
    res.json({ message: 'Acknowledged' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};