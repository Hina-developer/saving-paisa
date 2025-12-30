import mongoose from 'mongoose';

const investmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  transactionId: { type: String, required: true },
  screenshot: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  startDate: { type: Date },
  createdAt: { type: Date, default: Date.now },
  isNotified: { type: Boolean, default: false },
});

export default mongoose.model('Investment', investmentSchema);