import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

// @desc    Get all conversations
// @route   GET /api/chat/conversations
// @access  Public (for now)
export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find().sort({ lastMessageAt: -1 });
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get messages for a conversation
// @route   GET /api/chat/messages/:conversationId
// @access  Public
export const getMessages = async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.conversationId }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create or get a conversation (for simulator)
// @route   POST /api/chat/conversations
// @access  Public
export const createConversation = async (req, res) => {
    const { participantName, platform } = req.body;
    try {
        // Simple logic: check if one exists for this "name" (mocking user ID)
        let conversation = await Conversation.findOne({ 
            participants: { $in: [participantName] },
            platform 
        });

        if (!conversation) {
            conversation = await Conversation.create({
                participants: [participantName],
                platform,
                lastMessage: "Started a new conversation",
                unreadCount: 0
            });
        }
        res.json(conversation);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}
