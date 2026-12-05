
import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

// Lấy danh sách phiếu hỗ trợ, kèm lịch sử và đánh giá
router.get(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'technician', 'customer'),
  async (_req, res) => {
    try {
      const pool = await connectDatabase();
      const user = res.locals.user as {
        id: string;
        username: string;
        role: string;
        linkedEntityId?: string | null;
      };

      const request = pool.request();

      let filter = '';

      if (user.role === 'customer') {
        if (!user.linkedEntityId) {
          res.status(403).json({
            success: false,
            message: 'Tai khoan chua duoc lien ket voi khach hang.',
          });
          return;
        }

        request.input('entityId', sql.NVarChar(50), user.linkedEntityId);
        filter = 'WHERE CustomerId = @entityId';
      } else if (user.role === 'technician') {
        if (!user.linkedEntityId) {
          res.status(403).json({
            success: false,
            message: 'Tai khoan chua duoc lien ket voi ky thuat vien.',
          });
          return;
        }

        request.input('entityId', sql.NVarChar(50), user.linkedEntityId);
        filter = 'WHERE TechnicianId = @entityId';
      }

      const ticketsResult = await request.query(`
        SELECT
          Id AS id,
          Code AS code,
          CustomerId AS customerId,
          CustomerName AS customerName,
          CustomerPhone AS customerPhone,
          Address AS address,
          ServiceType AS serviceType,
          IncidentType AS incidentType,
          Description AS description,
          CONVERT(varchar(33), CreatedAt, 126) AS createdAt,
          CONVERT(varchar(33), SlaDueAt, 126) AS slaDueAt,
          CONVERT(varchar(33), CompletedAt, 126) AS completedAt,
          TechnicianId AS technicianId,
          TechnicianName AS technicianName,
          Priority AS priority,
          Status AS status,
          StaffNote AS staffNote,
          RootCause AS rootCause,
          ResolutionPlan AS resolutionPlan,
          ResultSummary AS resultSummary
        FROM Tickets
        ${filter}
        ORDER BY CreatedAt DESC
      `);

      const ticketIds = ticketsResult.recordset.map((ticket: any) => ticket.id);

      let timelineResult = { recordset: [] as any[] };
      let ratingsResult = { recordset: [] as any[] };

      if (ticketIds.length > 0) {
        const timelineRequest = pool.request();
        const ratingRequest = pool.request();

        ticketIds.forEach((id: string, index: number) => {
          timelineRequest.input(`id${index}`, sql.NVarChar(50), id);
          ratingRequest.input(`id${index}`, sql.NVarChar(50), id);
        });

        const idParams = ticketIds.map((_: string, index: number) => `@id${index}`).join(', ');

        timelineResult = await timelineRequest.query(`
          SELECT
            Id AS id,
            TicketId AS ticketId,
            CONVERT(varchar(33), Timestamp, 126) AS timestamp,
            Status AS status,
            ActorName AS actorName,
            ActorRole AS actorRole,
            Note AS note
          FROM TicketTimeline
          WHERE TicketId IN (${idParams})
          ORDER BY Timestamp ASC
        `);

        ratingsResult = await ratingRequest.query(`
          SELECT
            TicketId AS ticketId,
            Score AS score,
            Comment AS comment,
            CONVERT(varchar(33), RatedAt, 126) AS ratedAt
          FROM TicketRatings
          WHERE TicketId IN (${idParams})
        `);
      }

      const data = ticketsResult.recordset.map((ticket: any) => ({
        ...ticket,
        timeline: timelineResult.recordset
          .filter((item: any) => item.ticketId === ticket.id)
          .map(({ ticketId, ...item }: any) => item),
        rating: ratingsResult.recordset
          .filter((item: any) => item.ticketId === ticket.id)
          .map(({ ticketId, ...item }: any) => item)[0],
      }));

      res.json({ success: true, data });
    } catch (error) {
      console.error('Loi lay danh sach phieu ho tro:', error);
      res.status(500).json({
        success: false,
        message: 'Khong the lay danh sach phieu ho tro',
      });
    }
  }
);

// Tạo phiếu hỗ trợ mới
router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'customer'),
  async (req, res) => {
  let transaction: sql.Transaction | null = null;

  try {
    const {
  id,
  customerId: requestedCustomerId,
      serviceType,
      incidentType,
      priority,
      description,
      address,
      technicianId,
      technicianName,
      status,
      createdAt,
      slaDueAt,
      timeline,
    } = req.body;
        const user = res.locals.user as {
      id: string;
      username: string;
      role: string;
      linkedEntityId?: string | null;
    };

    const customerId =
      user.role === 'customer'
        ? user.linkedEntityId
        : requestedCustomerId;

    if (!customerId) {
      res.status(403).json({
        success: false,
        message: 'Tai khoan chua duoc lien ket voi khach hang.',
      });
      return;
    }

    if (!customerId || !serviceType || !incidentType || !priority || !description?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap day du thong tin phieu ho tro',
      });
      return;
    }

    const pool = await connectDatabase();
    transaction = new sql.Transaction(pool);

    const customerResult = await pool.request()
      .input('customerId', sql.NVarChar(50), customerId)
      .query(`
        SELECT Id, FullName, Phone, Address
        FROM Customers
        WHERE Id = @customerId
      `);

    if (customerResult.recordset.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay khach hang',
      });
      return;
    }

    const customer = customerResult.recordset[0];
    const ticketId = id || `tkt-${Date.now()}`;
        const now =
      user.role === 'admin' && createdAt
        ? new Date(createdAt)
        : new Date();

    const dueDate =
      user.role === 'admin' && slaDueAt
        ? new Date(slaDueAt)
        : new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const assignedTechnicianId =
      user.role === 'admin' ? technicianId || null : null;

    const assignedTechnicianName =
      user.role === 'admin' ? technicianName || null : null;

    const initialStatus =
      user.role === 'admin'
        ? status || (assignedTechnicianId ? 'Đã phân công' : 'Chờ tiếp nhận')
        : 'Chờ tiếp nhận';

    const year = now.getFullYear();

    await transaction!.begin();

    const codeResult = await new sql.Request(transaction).query(`
      SELECT ISNULL(MAX(TRY_CONVERT(INT, RIGHT(Code, 4))), 100) + 1 AS nextNumber
      FROM Tickets
      WHERE Code LIKE 'YC-${year}-%'
    `);

    const nextNumber = String(codeResult.recordset[0].nextNumber).padStart(4, '0');
    const code = `YC-${year}-${nextNumber}`;

    await new sql.Request(transaction)
            .input('id', sql.NVarChar(50), ticketId)
      .input('code', sql.NVarChar(50), code)
      .input('customerId', sql.NVarChar(50), customerId)
      .input('customerName', sql.NVarChar(200), customer.FullName)
      .input('customerPhone', sql.NVarChar(20), customer.Phone || '')
      .input('address', sql.NVarChar(500), address || customer.Address || '')
      .input('serviceType', sql.NVarChar(100), serviceType)
      .input('incidentType', sql.NVarChar(200), incidentType)
      .input('description', sql.NVarChar(sql.MAX), description.trim())
      .input('createdAt', sql.DateTime2, now)
      .input('slaDueAt', sql.DateTime2, dueDate)
      .input('technicianId', sql.NVarChar(50), assignedTechnicianId)
      .input('technicianName', sql.NVarChar(200), assignedTechnicianName)
      .input('priority', sql.NVarChar(50), priority)
      .input('status', sql.NVarChar(50), initialStatus)
      .query(`
        INSERT INTO Tickets (
          Id, Code, CustomerId, CustomerName, CustomerPhone,
          Address, ServiceType, IncidentType, Description,
          CreatedAt, SlaDueAt, TechnicianId, TechnicianName,
          Priority, Status
        )
        VALUES (
          @id, @code, @customerId, @customerName, @customerPhone,
          @address, @serviceType, @incidentType, @description,
          @createdAt, @slaDueAt, @technicianId, @technicianName,
          @priority, @status
        )
      `);

        const timelineItems =
      user.role === 'admin' && Array.isArray(timeline)
        ? timeline
        : [
            {
              timestamp: now,
              status: initialStatus,
              actorName: user.username,
              actorRole: user.role,
              note: 'Khach hang tao phieu ho tro',
            },
          ];

    for (const item of timelineItems) {
      await new sql.Request(transaction)
        .input('id', sql.NVarChar(50), item.id || `tl-${Date.now()}-${Math.random()}`)
        .input('ticketId', sql.NVarChar(50), ticketId)
        .input('timestamp', sql.DateTime2, item.timestamp ? new Date(item.timestamp) : now)
        .input('status', sql.NVarChar(50), item.status || status || 'Chờ tiếp nhận')
        .input('actorName', sql.NVarChar(200), item.actorName || '')
        .input('actorRole', sql.NVarChar(50), item.actorRole || '')
        .input('note', sql.NVarChar(sql.MAX), item.note || '')
        .query(`
          INSERT INTO TicketTimeline
            (Id, TicketId, Timestamp, Status, ActorName, ActorRole, Note)
          VALUES
            (@id, @ticketId, @timestamp, @status, @actorName, @actorRole, @note)
        `);
    }

    await transaction!.commit();

    res.status(201).json({
      success: true,
      message: 'Da tao phieu ho tro',
      data: {
        id: ticketId,
        code,
      },
    });
  } catch (error) {
    try {
     if (transaction) {
  await transaction.rollback();
}
    } catch {}

    console.error('Loi tao phieu ho tro:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the tao phieu ho tro',
    });
  }
});

// Cập nhật thông tin phiếu và thêm lịch sử hoặc đánh giá

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'technician', 'customer'),
  async (req, res) => {
    try {
      const pool = await connectDatabase();
      const ticketId = req.params.id;
      const { updates, timelineEntry, rating } = req.body;

      const user = res.locals.user as {
        id: string;
        username: string;
        role: string;
        linkedEntityId?: string | null;
      };

      // Kiểm tra phiếu có tồn tại và xác định chủ sở hữu
      const ticketResult = await pool.request()
        .input('id', sql.NVarChar(50), ticketId)
        .query(`
          SELECT Id, CustomerId, TechnicianId, Status
          FROM Tickets
          WHERE Id = @id
        `);

      if (ticketResult.recordset.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Khong tim thay phieu ho tro',
        });
        return;
      }

      const ticket = ticketResult.recordset[0];

            // Kiểm tra quyền sở hữu phiếu
      if (
        user.role === 'customer' &&
        (!user.linkedEntityId || ticket.CustomerId !== user.linkedEntityId)
      ) {
        res.status(403).json({
          success: false,
          message: 'Ban khong co quyen truy cap phieu ho tro nay.',
        });
        return;
      }

      if (
        user.role === 'technician' &&
        (!user.linkedEntityId || ticket.TechnicianId !== user.linkedEntityId)
      ) {
        res.status(403).json({
          success: false,
          message: 'Phieu ho tro nay khong duoc giao cho ban.',
        });
        return;
      }

      // Không cho kỹ thuật viên cập nhật phiếu đã hủy hoặc hoàn thành
      if (
        user.role === 'technician' &&
        ['Đã hủy', 'Đã hoàn thành'].includes(ticket.Status)
      ) {
        res.status(403).json({
          success: false,
          message: 'Khong the cap nhat phieu da huy hoac hoan thanh.',
        });
        return;
      }

      // Khách hàng chỉ được gửi đánh giá
      if (user.role === 'customer') {
        if (updates || timelineEntry || !rating) {
          res.status(403).json({
            success: false,
            message: 'Khach hang chi duoc danh gia phieu ho tro cua minh.',
          });
          return;
        }

        if (
          !Number.isInteger(rating.score) ||
          rating.score < 1 ||
          rating.score > 5
        ) {
          res.status(400).json({
            success: false,
            message: 'Diem danh gia phai tu 1 den 5.',
          });
          return;
        }

        await pool.request()
          .input('ticketId', sql.NVarChar(50), ticketId)
          .input('score', sql.Int, rating.score)
          .input('comment', sql.NVarChar(sql.MAX), rating.comment || '')
          .input('ratedAt', sql.DateTime2, new Date())
          .query(`
            MERGE TicketRatings AS target
            USING (SELECT @ticketId AS TicketId) AS source
            ON target.TicketId = source.TicketId
            WHEN MATCHED THEN
              UPDATE SET Score = @score, Comment = @comment, RatedAt = @ratedAt
            WHEN NOT MATCHED THEN
              INSERT (TicketId, Score, Comment, RatedAt)
              VALUES (@ticketId, @score, @comment, @ratedAt);
          `);

        res.json({
          success: true,
          message: 'Da gui danh gia phieu ho tro',
        });
        return;
      }

      // Admin và kỹ thuật viên không sử dụng chức năng đánh giá khách hàng
      if (rating) {
        res.status(403).json({
          success: false,
          message: 'Chuc nang danh gia chi danh cho khach hang.',
        });
        return;
      }

      const adminFields: Record<string, string> = {
        priority: 'Priority',
        incidentType: 'IncidentType',
        serviceType: 'ServiceType',
        description: 'Description',
        address: 'Address',
        technicianId: 'TechnicianId',
        technicianName: 'TechnicianName',
        status: 'Status',
        staffNote: 'StaffNote',
        rootCause: 'RootCause',
        resolutionPlan: 'ResolutionPlan',
        resultSummary: 'ResultSummary',
        completedAt: 'CompletedAt',
      };

      const technicianFields: Record<string, string> = {
        status: 'Status',
        staffNote: 'StaffNote',
        rootCause: 'RootCause',
        resolutionPlan: 'ResolutionPlan',
        resultSummary: 'ResultSummary',
        completedAt: 'CompletedAt',
      };

      const allowedFields =
        user.role === 'admin' ? adminFields : technicianFields;

      const request = pool.request()
        .input('id', sql.NVarChar(50), ticketId);

      const setClauses: string[] = [];

      if (updates && typeof updates === 'object') {
        for (const [key, value] of Object.entries(updates)) {
          const column = allowedFields[key];

          if (!column) {
            res.status(403).json({
              success: false,
              message: 'Ban khong co quyen thay doi truong du lieu nay.',
            });
            return;
          }

          setClauses.push(`${column} = @${key}`);

          if (key === 'completedAt') {
            request.input(
              key,
              sql.DateTime2,
              value ? new Date(value as string) : null
            );
          } else if (
            ['description', 'staffNote', 'rootCause', 'resolutionPlan', 'resultSummary'].includes(key)
          ) {
            request.input(key, sql.NVarChar(sql.MAX), value ?? null);
          } else if (key === 'address') {
            request.input(key, sql.NVarChar(500), value ?? null);
          } else if (key === 'technicianName') {
            request.input(key, sql.NVarChar(200), value ?? null);
          } else if (key === 'technicianId') {
            request.input(key, sql.NVarChar(50), value ?? null);
          } else if (key === 'priority' || key === 'status') {
            request.input(key, sql.NVarChar(50), value ?? null);
          } else if (key === 'serviceType') {
            request.input(key, sql.NVarChar(100), value ?? null);
          } else {
            request.input(key, sql.NVarChar(200), value ?? null);
          }
        }
      }

      if (setClauses.length > 0) {
        await request.query(`
          UPDATE Tickets
          SET ${setClauses.join(', ')}
          WHERE Id = @id
        `);
      }

      // Ghi lịch sử với danh tính lấy từ JWT
      if (timelineEntry) {
        await pool.request()
          .input('id', sql.NVarChar(50), `tl-${Date.now()}`)
          .input('ticketId', sql.NVarChar(50), ticketId)
          .input(
            'timestamp',
            sql.DateTime2,
            new Date()
          )
          .input(
            'status',
            sql.NVarChar(50),
            updates?.status || timelineEntry.status || ''
          )
          .input('actorName', sql.NVarChar(200), user.username)
          .input('actorRole', sql.NVarChar(50), user.role)
          .input('note', sql.NVarChar(sql.MAX), timelineEntry.note || '')
          .query(`
            INSERT INTO TicketTimeline
              (Id, TicketId, Timestamp, Status, ActorName, ActorRole, Note)
            VALUES
              (@id, @ticketId, @timestamp, @status, @actorName, @actorRole, @note)
          `);
      }

      res.json({
        success: true,
        message: 'Da cap nhat phieu ho tro',
      });
    } catch (error) {
      console.error('Loi cap nhat phieu ho tro:', error);
      res.status(500).json({
        success: false,
        message: 'Khong the cap nhat phieu ho tro',
      });
    }
  }
);


// Xóa phiếu và dữ liệu lịch sử, đánh giá liên quan
router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('admin'),
  async (req, res) => {
  let transaction: sql.Transaction | null = null;

  try {
    const pool = await connectDatabase();
    transaction = new sql.Transaction(pool);

    const ticketId = req.params.id;

    await transaction.begin();

    const exists = await new sql.Request(transaction)
      .input('id', sql.NVarChar(50), ticketId)
      .query('SELECT Id FROM Tickets WHERE Id = @id');

    if (exists.recordset.length === 0) {
      await transaction.rollback();

      res.status(404).json({
        success: false,
        message: 'Khong tim thay phieu ho tro',
      });
      return;
    }

    await new sql.Request(transaction)
      .input('id', sql.NVarChar(50), ticketId)
      .query('DELETE FROM TicketRatings WHERE TicketId = @id');

    await new sql.Request(transaction)
      .input('id', sql.NVarChar(50), ticketId)
      .query('DELETE FROM TicketTimeline WHERE TicketId = @id');

    await new sql.Request(transaction)
      .input('id', sql.NVarChar(50), ticketId)
      .query('DELETE FROM Tickets WHERE Id = @id');

    await transaction.commit();

    res.json({
      success: true,
      message: 'Da xoa phieu ho tro',
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch {}
    }

    console.error('Loi xoa phieu ho tro:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the xoa phieu ho tro',
    });
  }
});
export default router;