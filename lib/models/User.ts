import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
  },
  role: {
    type: String,
    enum: ['user', 'admin'],  // Sirf 'user' aur 'admin'
    default: 'user',
  },
  location: {
    type: String,
    default: '',
  },
  skills: [{
    type: String,
  }],
  interests: [{
    type: String,
  }],
  trustScore: {
    type: Number,
    default: 75,
  },
  contributions: {
    type: Number,
    default: 0,
  },
  badges: [{
    type: String,
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.User || mongoose.model('User', UserSchema);