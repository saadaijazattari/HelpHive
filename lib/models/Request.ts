import mongoose from 'mongoose';

const RequestSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  tags: [{
    type: String,
  }],
  category: {
    type: String,
    enum: ['Web Development', 'Design', 'Career', 'Mobile Development', 'Data Science', 'Other'],
    default: 'Other',
  },
  urgency: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Solved'],
    default: 'Open',
  },
  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  requesterName: {
    type: String,
    required: true,
  },
  requesterLocation: {
    type: String,
    default: '',
  },
  helpers: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: String,
    helpContent: String,
    offeredAt: { type: Date, default: Date.now },
  }],
  helperCount: {
    type: Number,
    default: 0,
  },
  aiSummary: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Request || mongoose.model('Request', RequestSchema);