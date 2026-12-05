import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';

const router = Router();

function mapNotification(row: any) {
  return {
    id: row.Id,
    type: row.Type || 'info',
    title: row.Title || '',
    message: row.Message || '',
    createdAt: row.CreatedAt,
    isRead: row.IsRead,
    ticketId: row.TicketId || undefined,
    targetRoles: row.TargetRoles
      ? row.TargetRoles.split(',').filter(Boolean)
      : [],
    targetEntityId: row.TargetEntityId || undefined,
  };
}

// Lấy danh sách thông báo
router.get('/', async (_req, res) => {
  try {
    const pool = await connectDatabase();
    const result = await pool.request().query(`
      SELECT *
      FROM Notifications
      ORDER BY CreatedAt DESC
    `);

    res.json({
      success: true,
      data: result.recordset.map(mapNotification),
    });
  } catch (error) {
    console.error('Loi lay thong bao:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the lay danh sach thong bao',
    });
  }
});

// Tạo thông báo
router.post('/', async (req, res) => {
  try {
    const {
      id,
      type,
      title,
      message,
      createdAt,
      isRead,
      ticketId,
      targetRoles,
      targetEntityId,
    } = req.body;

    if (!id || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Thieu thong tin thong bao',
      });
    }

    const pool = await connectDatabase();

    await pool.request()
      .input('Id', sql.NVarChar(50), id)
      .input('Type', sql.NVarChar(50), type || 'info')
      .input('Title', sql.NVarChar(200), title)
      .input('Message', sql.NVarChar(sql.MAX), message)
      .input('CreatedAt', sql.DateTime2, createdAt ? new Date(createdAt) : new Date())
      .input('IsRead', sql.Bit, Boolean(isRead))
      .input('TicketId', sql.NVarChar(50), ticketId || null)
      .input('TargetRoles', sql.NVarChar(200), Array.isArray(targetRoles) ? targetRoles.join(',') : '')
      .input('TargetEntityId', sql.NVarChar(50), targetEntityId || null)
      .query(`
        INSERT INTO Notifications (
          Id, Type, Title, Message, CreatedAt, IsRead,
          TicketId, TargetRoles, TargetEntityId
        )
        VALUES (
          @Id, @Type, @Title, @Message, @CreatedAt, @IsRead,
          @TicketId, @TargetRoles, @TargetEntityId
        )
      `);

    res.status(201).json({
      success: true,
      message: 'Tao thong bao thanh cong',
    });
  } catch (error) {
    console.error('Loi tao thong bao:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the tao thong bao',
    });
  }
});

// Đánh dấu một thông báo đã đọc
router.put('/:id/read', async (req, res) => {
  try {
    const pool = await connectDatabase();

    await pool.request()
      .input('Id', sql.NVarChar(50), req.params.id)
      .query(`
        UPDATE Notifications
        SET IsRead = 1
        WHERE Id = @Id
      `);

    res.json({
      success: true,
      message: 'Cap nhat thong bao thanh cong',
    });
  } catch (error) {
    console.error('Loi cap nhat thong bao:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the cap nhat thong bao',
    });
  }
});

// Đánh dấu tất cả thông báo đã đọc
router.put('/read-all', async (req, res) => {
  try {
    const { targetRoles, targetEntityId } = req.body;

    if (!Array.isArray(targetRoles) || targetRoles.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Thieu vai tro nguoi nhan',
      });
    }

    const pool = await connectDatabase();
    const request = pool.request();

    const roleConditions = targetRoles.map(
      (_: string, index: number) => `@Role${index}`
    );

    targetRoles.forEach((role: string, index: number) => {
      request.input(`Role${index}`, sql.NVarChar(50), role);
    });

    request.input(
      'TargetEntityId',
      sql.NVarChar(50),
      targetEntityId || null
    );

    await request.query(`
      UPDATE Notifications
      SET IsRead = 1
      WHERE IsRead = 0
        AND EXISTS (
          SELECT 1
          FROM STRING_SPLIT(ISNULL(TargetRoles, ''), ',') AS role
          WHERE LTRIM(RTRIM(role.value)) IN (${roleConditions.join(', ')})
        )
        AND (
          @TargetEntityId IS NULL
          OR TargetEntityId IS NULL
          OR TargetEntityId = @TargetEntityId
        )
    `);

    res.json({
      success: true,
      message: 'Da danh dau tat ca thong bao',
    });
  } catch (error) {
    console.error('Loi danh dau tat ca thong bao:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the cap nhat thong bao',
    });
  }
});

export default router;

