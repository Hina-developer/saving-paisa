import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  balance: { type: Number, default: 0 },
  referralEarnings: { type: Number, default: 0 },
  adEarnings: { type: Number, default: 0 },
  referralCode: { type: String, unique: true },
  isAdmin: { type: Boolean, default: false },
  hasActiveInvestment: { type: Boolean, default: false },
});

export default mongoose.model('User', userSchema);