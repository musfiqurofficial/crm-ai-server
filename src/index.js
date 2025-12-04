import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.send('API is running...');
});

import { notFound, errorHandler } from './middleware/errorMiddleware.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import Message from './models/Message.js';
import Conversation from './models/Conversation.js';
import { aiService } from './services/aiService.js';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { GoogleGenerativeAI } from '@google/generative-ai';

app.use('/api/users', authRoutes);
app.use('/api/chat', chatRoutes);

// Error Handling Middleware (MUST BE LAST)
app.use(notFound);
app.use(errorHandler);

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Allow all origins for now, restrict in production
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
  });

  socket.on('sendMessage', async (data) => {
    console.log('Message received:', data);
    
    try {
        // Extract message content from either 'content' or 'message' field for backward compatibility
        const messageContent = data.content || data.message;
        const messageSender = data.sender;
        const roomId = data.roomId;

        if (!messageContent || !messageSender || !roomId) {
            console.error('Invalid message data:', data);
            return;
        }

        // 1. Save User/Agent Message to DB
        const userMsg = await Message.create({
            conversationId: roomId,
            sender: messageSender,
            content: messageContent,
            timestamp: new Date()
        });

        // 2. Update Conversation (last message, etc.)
        await Conversation.findByIdAndUpdate(roomId, {
            lastMessage: messageContent,
            lastMessageAt: new Date(),
            $inc: { unreadCount: messageSender === 'user' ? 1 : 0 } // Increment unread if user sent it
        });

        // 3. Broadcast message to everyone in the room
        // Send the full DB object so IDs match
        io.to(roomId).emit('receiveMessage', {
            id: userMsg._id.toString(),
            _id: userMsg._id.toString(),
            content: userMsg.content,
            sender: userMsg.sender,
            timestamp: userMsg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            conversationId: userMsg.conversationId
        });

        // 4. If message is from user (customer), trigger AI reply
        if (messageSender === 'user') {
            console.log('Triggering AI response for user message:', messageContent);
            
            // Fetch recent history (last 10 messages) to provide context
            const history = await Message.find({ conversationId: roomId })
                .sort({ timestamp: -1 })
                .limit(10);
            
            // Reverse to chronological order and exclude the current message we just saved
            const sortedHistory = history.reverse().filter(m => m._id.toString() !== userMsg._id.toString());

            const aiResponseText = await aiService.generateResponse(messageContent, sortedHistory);

            // Save AI Message to DB
            const aiMsg = await Message.create({
                conversationId: roomId,
                sender: 'agent',
                content: aiResponseText,
                isAi: true,
                timestamp: new Date()
            });

            // Update Conversation again
            await Conversation.findByIdAndUpdate(roomId, {
                lastMessage: aiResponseText,
                lastMessageAt: new Date(),
                unreadCount: 0 // Reset unread count when AI replies
            });

            const aiMessagePayload = {
                id: aiMsg._id.toString(),
                _id: aiMsg._id.toString(),
                content: aiMsg.content,
                sender: aiMsg.sender,
                timestamp: aiMsg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                conversationId: aiMsg.conversationId,
                isAi: true
            };

            // Simulate a small delay for natural feel
            setTimeout(() => {
                console.log('Sending AI response:', aiResponseText);
                io.to(roomId).emit('receiveMessage', aiMessagePayload);
            }, 1500);
        }
    } catch (error) {
        console.error("Socket Message Error:", error);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
