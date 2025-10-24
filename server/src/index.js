import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { connectDB } from './db.js';
import groceriesRouter from './routes/groceries.js';
import authRouter from './routes/auth.js';
import { authRequired } from './middleware/auth.js';
import productsRouter from './routes/products.js';
import cartRouter from './routes/cart.js';
import path from 'path';
import ordersRouter from './routes/orders.js';
import analyticsRouter from './routes/analytics.js';
import offersRouter from './routes/offers.js';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Static files for uploaded images
app.use('/uploads', express.static(path.resolve(process.cwd(), 'server', 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/groceries', authRequired, groceriesRouter);
app.use('/api/products', productsRouter); // public browse and detail; admin ops inside route enforce auth
app.use('/api/cart', authRequired, cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/offers', offersRouter);

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/grocery_app';

connectDB(MONGODB_URI)
  .then(() => {
    const server = http.createServer(app);
    const io = new SocketIOServer(server, {
      cors: {
        origin: 'http://localhost:5173',
        credentials: true
      }
    });

    app.set('io', io);

    io.use((socket, next) => {
      try {
        const token = socket.handshake.auth && socket.handshake.auth.token;
        if (!token) return next(); 
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = payload.id || payload._id;
        return next();
      } catch (e) {
        return next();
      }
    });

    io.on('connection', (socket) => {
      if (socket.userId) {
        socket.join(`user:${socket.userId}`);
      }
    });

    server.listen(PORT, () => console.log(`server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('failed to connect db', err);
    process.exit(1);
  });
// touch to restart nodemon

