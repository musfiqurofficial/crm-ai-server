import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  participants: [{
    type: String, // For now, just storing names or IDs. Ideally, reference User model if exists.
    required: true
  }],
  platform: {
    type: String,
    enum: ['whatsapp', 'facebook', 'instagram', 'email', 'simulator'],
    default: 'simulator'
  },
  lastMessage: {
    type: String
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  unreadCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['open', 'closed', 'pending'],
    default: 'open'
  }
}, {
  timestamps: true
});

const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;
