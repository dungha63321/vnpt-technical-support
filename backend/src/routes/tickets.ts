
import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';

const router = Router();

// Lấy danh sách phiếu hỗ trợ, kèm lịch sử và đánh giá
router.get('/', async (_req, res) => {
  try {
    const pool = await connectDatabase();

    const ticketsResult = await pool.request().query(`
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
      ORDER BY CreatedAt DESC
    `);

    const timelineResult = await pool.request().query(`
      SELECT
        Id AS id,
        TicketId AS ticketId,
        CONVERT(varchar(33), Timestamp, 126) AS timestamp,
        Status AS status,
        ActorName AS actorName,
        ActorRole AS actorRole,
        Note AS note
      FROM TicketTimeline
      ORDER BY Timestamp ASC
    `);

    const ratingsResult = await pool.request().query(`
      SELECT
        TicketId AS ticketId,
        Score AS score,
        Comment AS comment,
        CONVERT(varchar(33), RatedAt, 126) AS ratedAt
      FROM TicketRatings
    `);

    const data = ticketsResult.recordset.map((ticket: any) => ({
      ...ticket,
      timeline: timelineResult.recordset
        .filter((item: any) => item.ticketId === ticket.id)
        .map(({ ticketId, ...item }: any) => item),
      rating: ratingsResult.recordset
        .filter((item: any) => item.ticketId === ticket.id)
        .map(({ ticketId, ...item }: any) => item)[0],
    }));

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Loi lay danh sach phieu ho tro:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the lay danh sach phieu ho tro',
    });
  }
});

// Tạo phiếu hỗ trợ mới
router.post('/', async (req, res) => {
  let transaction: sql.Transaction | null = null;

  try {
    const {
      id,
      customerId,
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
    const now = createdAt ? new Date(createdAt) : new Date();
    const dueDate = slaDueAt
      ? new Date(slaDueAt)
      : new Date(now.getTime() + 24 * 60 * 60 * 1000);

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
      .input('technicianId', sql.NVarChar(50), technicianId || null)
      .input('technicianName', sql.NVarChar(200), technicianName || null)
      .input('priority', sql.NVarChar(50), priority)
      .input('status', sql.NVarChar(50), status || (technicianId ? 'Đã phân công' : 'Chờ tiếp nhận'))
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

    const timelineItems = Array.isArray(timeline) ? timeline : [];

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
router.put('/:id', async (req, res) => {
  try {
    const pool = await connectDatabase();
    const ticketId = req.params.id;
    const { updates, timelineEntry, rating } = req.body;

    const allowedFields: Record<string, string> = {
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

    const request = pool.request()
      .input('id', sql.NVarChar(50), ticketId);

    const setClauses: string[] = [];

    if (updates && typeof updates === 'object') {
      for (const [key, value] of Object.entries(updates)) {
        const column = allowedFields[key];

        if (column) {
          setClauses.push(`${column} = @${key}`);

          if (key === 'completedAt') {
            request.input(key, sql.DateTime2, value ? new Date(value as string) : null);
          } else if (['description', 'staffNote', 'rootCause', 'resolutionPlan', 'resultSummary'].includes(key)) {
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
    }

    if (setClauses.length > 0) {
      const result = await request.query(`
        UPDATE Tickets
        SET ${setClauses.join(', ')}
        WHERE Id = @id;

        SELECT @@ROWCOUNT AS affectedRows;
      `);

      if (result.recordset[0].affectedRows === 0) {
        res.status(404).json({
          success: false,
          message: 'Khong tim thay phieu ho tro',
        });
        return;
      }
    } else {
      const exists = await pool.request()
        .input('id', sql.NVarChar(50), ticketId)
        .query('SELECT Id FROM Tickets WHERE Id = @id');

      if (exists.recordset.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Khong tim thay phieu ho tro',
        });
        return;
      }
    }

    if (timelineEntry) {
      await pool.request()
        .input('id', sql.NVarChar(50), timelineEntry.id || `tl-${Date.now()}`)
        .input('ticketId', sql.NVarChar(50), ticketId)
        .input('timestamp', sql.DateTime2, timelineEntry.timestamp ? new Date(timelineEntry.timestamp) : new Date())
        .input('status', sql.NVarChar(50), timelineEntry.status || '')
        .input('actorName', sql.NVarChar(200), timelineEntry.actorName || '')
        .input('actorRole', sql.NVarChar(50), timelineEntry.actorRole || '')
        .input('note', sql.NVarChar(sql.MAX), timelineEntry.note || '')
        .query(`
          INSERT INTO TicketTimeline
            (Id, TicketId, Timestamp, Status, ActorName, ActorRole, Note)
          VALUES
            (@id, @ticketId, @timestamp, @status, @actorName, @actorRole, @note)
        `);
    }

    if (rating) {
      await pool.request()
        .input('ticketId', sql.NVarChar(50), ticketId)
        .input('score', sql.Int, rating.score)
        .input('comment', sql.NVarChar(sql.MAX), rating.comment || '')
        .input('ratedAt', sql.DateTime2, rating.ratedAt ? new Date(rating.ratedAt) : new Date())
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
});

// Xóa phiếu và dữ liệu lịch sử, đánh giá liên quan
router.delete('/:id', async (req, res) => {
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