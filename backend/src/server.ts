
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDatabase } from './config/database';
import { authenticateToken } from './middleware/auth';
import customersRouter from './routes/customers';
import techniciansRouter from './routes/technicians';
import equipmentRouter from './routes/equipment';
import ticketsRouter from './routes/tickets';
import usersRouter from './routes/users';
import notificationsRouter from './routes/notifications';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Cho phep website gui yeu cau den backend
app.use(cors());

// Cho phep backend doc du lieu JSON
app.use(express.json());

// API quan ly khach hang
app.use('/api/customers', authenticateToken, customersRouter);
app.use('/api/technicians', authenticateToken, techniciansRouter);
app.use('/api/equipment', authenticateToken, equipmentRouter);
app.use('/api/tickets', authenticateToken, ticketsRouter);
app.use('/api/users', usersRouter);
app.use('/api/notifications', authenticateToken, notificationsRouter);

// API kiem tra backend va SQL Server
app.get('/api/health', async (_req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request().query(
      'SELECT DB_NAME() AS databaseName'
    );

    res.json({
      success: true,
      message: 'Backend va SQL Server hoat dong!',
      database: result.recordset[0].databaseName,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: 'Khong the ket noi SQL Server',
    });
  }
});

// Khoi dong backend
app.listen(PORT, () => {
  console.log(`Backend dang chay tai http://localhost:${PORT}`);
});

