import express from 'express';
import { getConversations, getMessages, createConversation } from '../controllers/chatController.js';

const router = express.Router();

router.get('/conversations', getConversations);
router.get('/messages/:conversationId', getMessages);
router.post('/conversations', createConversation);

export default router;
