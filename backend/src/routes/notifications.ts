import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';
import { authenticateToken } from '../middleware/auth';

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

router.get('/', authenticateToken, async (_req, res) => {
  try {
    const pool = await connectDatabase();
    const user = res.locals.user as {
      role: string;
      linkedEntityId?: string | null;
    };

    const result = await pool.request()
      .input('role', sql.NVarChar(50), user.role)
      .input('entityId', sql.NVarChar(50), user.linkedEntityId || null)
      .query(`
        SELECT *
        FROM Notifications
        WHERE EXISTS (
          SELECT 1
          FROM STRING_SPLIT(ISNULL(TargetRoles, ''), ',') AS role
          WHERE LTRIM(RTRIM(role.value)) = @role
        )
        AND (
          @role = 'admin'
          OR TargetEntityId IS NULL
          OR TargetEntityId = @entityId
        )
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
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { type, title, message, ticketId, targetRoles, targetEntityId } = req.body;

    if (!title || !message) {
      res.status(400).json({
        success: false,
        message: 'Thieu thong tin thong bao',
      });
      return;
    }

    const user = res.locals.user as {
      id: string;
      username: string;
      role: string;
      linkedEntityId?: string | null;
    };

    const pool = await connectDatabase();

    let finalRoles: string[] = [];
    let finalEntityId: string | null = null;

    // Kiểm tra phiếu hỗ trợ nếu có
    let ticket: any = null;

    if (ticketId) {
      const ticketResult = await pool.request()
        .input('ticketId', sql.NVarChar(50), ticketId)
        .query(`
          SELECT Id, CustomerId, TechnicianId
          FROM Tickets
          WHERE Id = @ticketId
        `);

      if (ticketResult.recordset.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Khong tim thay phieu ho tro',
        });
        return;
      }

      ticket = ticketResult.recordset[0];
    }

    if (user.role === 'admin') {
      if (
        !Array.isArray(targetRoles) ||
        targetRoles.length === 0 ||
        !targetRoles.every((role: string) =>
          ['admin', 'technician', 'customer'].includes(role)
        )
      ) {
        res.status(400).json({
          success: false,
          message: 'Vai tro nhan thong bao khong hop le',
        });
        return;
      }

      finalRoles = [...new Set(targetRoles)];
      finalEntityId = targetEntityId || null;
    } else if (user.role === 'customer') {
      if (
        !ticket ||
        !user.linkedEntityId ||
        ticket.CustomerId !== user.linkedEntityId
      ) {
        res.status(403).json({
          success: false,
          message: 'Ban khong co quyen tao thong bao cho phieu nay',
        });
        return;
      }

      finalRoles = ticket.TechnicianId
        ? ['admin', 'technician']
        : ['admin'];

      finalEntityId = ticket.TechnicianId || null;
    } else if (user.role === 'technician') {
      if (
        !ticket ||
        !user.linkedEntityId ||
        ticket.TechnicianId !== user.linkedEntityId
      ) {
        res.status(403).json({
          success: false,
          message: 'Ban khong co quyen tao thong bao cho phieu nay',
        });
        return;
      }

      finalRoles = ['admin', 'customer'];
      finalEntityId = ticket.CustomerId;
    } else {
      res.status(403).json({
        success: false,
        message: 'Ban khong co quyen tao thong bao',
      });
      return;
    }

    const notificationId =
      `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    await pool.request()
      .input('Id', sql.NVarChar(50), notificationId)
      .input('Type', sql.NVarChar(50), type || 'info')
      .input('Title', sql.NVarChar(200), title)
      .input('Message', sql.NVarChar(sql.MAX), message)
      .input('TicketId', sql.NVarChar(50), ticketId || null)
      .input('TargetRoles', sql.NVarChar(200), finalRoles.join(','))
      .input('TargetEntityId', sql.NVarChar(50), finalEntityId)
      .query(`
        INSERT INTO Notifications (
          Id, Type, Title, Message, CreatedAt, IsRead,
          TicketId, TargetRoles, TargetEntityId
        )
        VALUES (
          @Id, @Type, @Title, @Message, GETDATE(), 0,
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

router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const pool = await connectDatabase();
    const user = res.locals.user as {
      role: string;
      linkedEntityId?: string | null;
    };

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .input('role', sql.NVarChar(50), user.role)
      .input('entityId', sql.NVarChar(50), user.linkedEntityId || null)
      .query(`
        UPDATE Notifications
        SET IsRead = 1
        WHERE Id = @id
          AND EXISTS (
            SELECT 1
            FROM STRING_SPLIT(ISNULL(TargetRoles, ''), ',') AS role
            WHERE LTRIM(RTRIM(role.value)) = @role
          )
          AND (
            @role = 'admin'
            OR TargetEntityId IS NULL
            OR TargetEntityId = @entityId
          );

        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (result.recordset[0].affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay thong bao hoac ban khong co quyen.',
      });
      return;
    }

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

router.put('/read-all', authenticateToken, async (_req, res) => {
  try {
    const pool = await connectDatabase();
    const user = res.locals.user as {
      role: string;
      linkedEntityId?: string | null;
    };

    await pool.request()
      .input('role', sql.NVarChar(50), user.role)
      .input('entityId', sql.NVarChar(50), user.linkedEntityId || null)
      .query(`
        UPDATE Notifications
        SET IsRead = 1
        WHERE IsRead = 0
          AND EXISTS (
            SELECT 1
            FROM STRING_SPLIT(ISNULL(TargetRoles, ''), ',') AS role
            WHERE LTRIM(RTRIM(role.value)) = @role
          )
          AND (
            @role = 'admin'
            OR TargetEntityId IS NULL
            OR TargetEntityId = @entityId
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

