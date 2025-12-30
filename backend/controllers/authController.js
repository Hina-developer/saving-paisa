// controllers/authController.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Investment from '../models/Investment.js';

export const signup = async (req, res) => {
  const { username, email, password, referralCode } = req.body;

  try {
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) return res.status(400).json({ message: 'User exists' });

    const hashed = await bcrypt.hash(password, 10);
    const refCode = username.toUpperCase() + Math.floor(100 + Math.random() * 900);

    const user = new User({
      username,
      email,
      password: hashed,
      referralCode: refCode,
      referredBy: referralCode || null,
    });
    await user.save();

    // Referral bonus
    if (referralCode) {
      const referrer = await User.findOne({ referralCode });
      if (referrer) {
        referrer.referralEarnings += 50;
        await referrer.save();
      }
    }

    res.status(201).json({ message: 'Signup success', userId: user._id });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({
      $or: [{ username }, { email: username }],
    });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const activeInv = await Investment.findOne({
      user: user._id,
      status: 'approved',
    });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        balance: user.balance,
        referralEarnings: user.referralEarnings,
        adEarnings: user.adEarnings,
        referralCode: user.referralCode,
        isAdmin: user.isAdmin,
        hasActiveInvestment: !!activeInv,
        latestInvestmentId: activeInv?._id?.toString(),
      },
      token,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// NEW: Get current user
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const activeInv = await Investment.findOne({
      user: user._id,
      status: 'approved',
    });

    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        balance: user.balance,
        referralEarnings: user.referralEarnings,
        adEarnings: user.adEarnings,
        referralCode: user.referralCode,
        isAdmin: user.isAdmin,
        hasActiveInvestment: !!activeInv,
        latestInvestmentId: activeInv?._id?.toString(),
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};