// models/Plan.js
import mongoose from 'mongoose';

const planSchema = new mongoose.Schema({
  investmentAmount: { type: Number, required: true, unique: true },
  dailyReturn: { type: Number, required: true },
  totalReturn: { type: Number, required: true },
  duration: { type: Number, required: true } // in days
});

export default mongoose.model('Plan', planSchema);