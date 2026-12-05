
import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

// Lấy danh sách kỹ thuật viên
router.get('/', authenticateToken, authorizeRoles('admin', 'technician'), async (_req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request().query(`
      SELECT
        Id AS id,
        EmployeeCode AS employeeCode,
        FullName AS fullName,
        Phone AS phone,
        Email AS email,
        Area AS area,
        AvatarUrl AS avatarUrl,
        Status AS status,
        CompletedHistoricalCount AS completedHistoricalCount,
        AvgResolutionHours AS avgResolutionHours
      FROM Technicians
      ORDER BY EmployeeCode DESC
    `);

    res.json({ success: true, data: result.recordset });
  } catch (error) {
    console.error('Loi lay danh sach ky thuat vien:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the lay danh sach ky thuat vien',
    });
  }
});

// Thêm kỹ thuật viên
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const {
      fullName,
      phone,
      email,
      area,
      avatarUrl,
      status,
      avgResolutionHours,
    } = req.body;

    if (!fullName?.trim() || !phone?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap ho ten va so dien thoai',
      });
      return;
    }

    const pool = await connectDatabase();

    const codeResult = await pool.request().query(`
      SELECT ISNULL(
        MAX(TRY_CONVERT(INT, SUBSTRING(EmployeeCode, 7, 20))), 0
      ) + 1 AS nextNumber
      FROM Technicians
      WHERE EmployeeCode LIKE 'KTV-KA%'
    `);

    const nextNumber = String(codeResult.recordset[0].nextNumber).padStart(2, '0');
    const id = `tech-${Date.now()}`;
    const employeeCode = `KTV-KA${nextNumber}`;

    const result = await pool.request()
      .input('id', sql.NVarChar(50), id)
      .input('employeeCode', sql.NVarChar(50), employeeCode)
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('phone', sql.NVarChar(20), phone.trim())
      .input('email', sql.NVarChar(200), email || '')
      .input('area', sql.NVarChar(200), area || '')
      .input('avatarUrl', sql.NVarChar(500), avatarUrl || '')
      .input('status', sql.NVarChar(50), status || 'Sẵn sàng')
      .input('avgResolutionHours', sql.Float, avgResolutionHours || 0)
      .query(`
        INSERT INTO Technicians (
          Id, EmployeeCode, FullName, Phone, Email, Area,
          AvatarUrl, Status, CompletedHistoricalCount, AvgResolutionHours
        )
        VALUES (
          @id, @employeeCode, @fullName, @phone, @email, @area,
          @avatarUrl, @status, 0, @avgResolutionHours
        );

        SELECT
          Id AS id,
          EmployeeCode AS employeeCode,
          FullName AS fullName,
          Phone AS phone,
          Email AS email,
          Area AS area,
          AvatarUrl AS avatarUrl,
          Status AS status,
          CompletedHistoricalCount AS completedHistoricalCount,
          AvgResolutionHours AS avgResolutionHours
        FROM Technicians
        WHERE Id = @id;
      `);

    res.status(201).json({
      success: true,
      data: result.recordset[0],
    });
  } catch (error) {
    console.error('Loi them ky thuat vien:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the them ky thuat vien',
    });
  }
});

// Cập nhật kỹ thuật viên
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const {
      fullName,
      phone,
      email,
      area,
      avatarUrl,
      status,
      completedHistoricalCount,
      avgResolutionHours,
    } = req.body;

    if (!fullName?.trim() || !phone?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap ho ten va so dien thoai',
      });
      return;
    }

    const pool = await connectDatabase();

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('phone', sql.NVarChar(20), phone.trim())
      .input('email', sql.NVarChar(200), email || '')
      .input('area', sql.NVarChar(200), area || '')
      .input('avatarUrl', sql.NVarChar(500), avatarUrl || '')
      .input('status', sql.NVarChar(50), status || 'Sẵn sàng')
      .input('completedHistoricalCount', sql.Int, completedHistoricalCount || 0)
      .input('avgResolutionHours', sql.Float, avgResolutionHours || 0)
      .query(`
        UPDATE Technicians
        SET FullName = @fullName,
            Phone = @phone,
            Email = @email,
            Area = @area,
            AvatarUrl = @avatarUrl,
            Status = @status,
            CompletedHistoricalCount = @completedHistoricalCount,
            AvgResolutionHours = @avgResolutionHours
        WHERE Id = @id;

        SELECT
          Id AS id,
          EmployeeCode AS employeeCode,
          FullName AS fullName,
          Phone AS phone,
          Email AS email,
          Area AS area,
          AvatarUrl AS avatarUrl,
          Status AS status,
          CompletedHistoricalCount AS completedHistoricalCount,
          AvgResolutionHours AS avgResolutionHours
        FROM Technicians
        WHERE Id = @id;
      `);

    if (result.recordset.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay ky thuat vien',
      });
      return;
    }

    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    console.error('Loi cap nhat ky thuat vien:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the cap nhat ky thuat vien',
    });
  }
});

// Xóa kỹ thuật viên
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .query(`
        DELETE FROM Technicians WHERE Id = @id;
        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (result.recordset[0].affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay ky thuat vien',
      });
      return;
    }

    res.json({ success: true, message: 'Da xoa ky thuat vien' });
  } catch (error) {
    console.error('Loi xoa ky thuat vien:', error);
    res.status(409).json({
      success: false,
      message: 'Khong the xoa ky thuat vien. Ky thuat vien co the dang duoc gan yeu cau ho tro.',
    });
  }
});

export default router;
