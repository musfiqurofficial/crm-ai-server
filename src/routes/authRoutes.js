import express from 'express';
import { authUser } from '../controllers/authController.js';
import { errorHandler } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.post('/login', authUser);

export default router;
