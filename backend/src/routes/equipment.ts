import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

// Lấy danh sách thiết bị
router.get('/', authenticateToken, authorizeRoles('admin', 'technician'), async (_req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request().query(`
      SELECT
        e.Id AS id,
        e.Code AS code,
        e.Name AS name,
        e.Category AS category,
        e.SerialNumber AS serialNumber,
        CONVERT(VARCHAR(10), e.ImportedAt, 23) AS importedAt,
        e.Status AS status,
        e.StorageLocation AS storageLocation,
        e.AssignedCustomerId AS assignedCustomerId,
        c.FullName AS assignedCustomerName,
        e.Notes AS notes
      FROM Equipment e
      LEFT JOIN Customers c ON e.AssignedCustomerId = c.Id
      ORDER BY e.Code DESC
    `);

    res.json({ success: true, data: result.recordset });
  } catch (error) {
    console.error('Loi lay danh sach thiet bi:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the lay danh sach thiet bi',
    });
  }
});

// Thêm thiết bị
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const {
      name,
      category,
      serialNumber,
      importedAt,
      status,
      storageLocation,
      assignedCustomerId,
      notes,
    } = req.body;

    if (!name?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap ten thiet bi',
      });
      return;
    }

    const pool = await connectDatabase();

    const codeResult = await pool.request().query(`
      SELECT ISNULL(
        MAX(TRY_CONVERT(INT, SUBSTRING(Code, 6, 20))), 0
      ) + 1 AS nextNumber
      FROM Equipment
      WHERE Code LIKE 'TB-KA%'
    `);

    const nextNumber = String(codeResult.recordset[0].nextNumber).padStart(2, '0');
    const id = `equipment-${Date.now()}`;
    const code = `TB-KA${nextNumber}`;

    const result = await pool.request()
      .input('id', sql.NVarChar(50), id)
      .input('code', sql.NVarChar(50), code)
      .input('name', sql.NVarChar(200), name.trim())
      .input('category', sql.NVarChar(100), category || '')
      .input('serialNumber', sql.NVarChar(100), serialNumber || '')
      .input('importedAt', sql.DateTime2, importedAt ? new Date(importedAt) : new Date())
      .input('status', sql.NVarChar(50), status || '')
      .input('storageLocation', sql.NVarChar(200), storageLocation || '')
      .input('assignedCustomerId', sql.NVarChar(50), assignedCustomerId || null)
      .input('notes', sql.NVarChar(sql.MAX), notes || '')
      .query(`
        INSERT INTO Equipment (
          Id, Code, Name, Category, SerialNumber, ImportedAt,
          Status, StorageLocation, AssignedCustomerId, Notes
        )
        VALUES (
          @id, @code, @name, @category, @serialNumber, @importedAt,
          @status, @storageLocation, @assignedCustomerId, @notes
        );

        SELECT
          e.Id AS id,
          e.Code AS code,
          e.Name AS name,
          e.Category AS category,
          e.SerialNumber AS serialNumber,
          CONVERT(VARCHAR(10), e.ImportedAt, 23) AS importedAt,
          e.Status AS status,
          e.StorageLocation AS storageLocation,
          e.AssignedCustomerId AS assignedCustomerId,
          c.FullName AS assignedCustomerName,
          e.Notes AS notes
        FROM Equipment e
        LEFT JOIN Customers c ON e.AssignedCustomerId = c.Id
        WHERE e.Id = @id;
      `);

    res.status(201).json({
      success: true,
      data: result.recordset[0],
    });
  } catch (error) {
    console.error('Loi them thiet bi:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the them thiet bi',
    });
  }
});

// Cập nhật thiết bị
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const {
      name,
      category,
      serialNumber,
      importedAt,
      status,
      storageLocation,
      assignedCustomerId,
      notes,
    } = req.body;

    if (!name?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap ten thiet bi',
      });
      return;
    }

    const pool = await connectDatabase();

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .input('name', sql.NVarChar(200), name.trim())
      .input('category', sql.NVarChar(100), category || '')
      .input('serialNumber', sql.NVarChar(100), serialNumber || '')
      .input('importedAt', sql.DateTime2, importedAt ? new Date(importedAt) : new Date())
      .input('status', sql.NVarChar(50), status || '')
      .input('storageLocation', sql.NVarChar(200), storageLocation || '')
      .input('assignedCustomerId', sql.NVarChar(50), assignedCustomerId || null)
      .input('notes', sql.NVarChar(sql.MAX), notes || '')
      .query(`
        UPDATE Equipment
        SET Name = @name,
            Category = @category,
            SerialNumber = @serialNumber,
            ImportedAt = @importedAt,
            Status = @status,
            StorageLocation = @storageLocation,
            AssignedCustomerId = @assignedCustomerId,
            Notes = @notes
        WHERE Id = @id;

        SELECT
          e.Id AS id,
          e.Code AS code,
          e.Name AS name,
          e.Category AS category,
          e.SerialNumber AS serialNumber,
          CONVERT(VARCHAR(10), e.ImportedAt, 23) AS importedAt,
          e.Status AS status,
          e.StorageLocation AS storageLocation,
          e.AssignedCustomerId AS assignedCustomerId,
          c.FullName AS assignedCustomerName,
          e.Notes AS notes
        FROM Equipment e
        LEFT JOIN Customers c ON e.AssignedCustomerId = c.Id
        WHERE e.Id = @id;
      `);

    if (result.recordset.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay thiet bi',
      });
      return;
    }

    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    console.error('Loi cap nhat thiet bi:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the cap nhat thiet bi',
    });
  }
});

// Xóa thiết bị
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .query(`
        DELETE FROM Equipment WHERE Id = @id;
        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (result.recordset[0].affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay thiet bi',
      });
      return;
    }

    res.json({ success: true, message: 'Da xoa thiet bi' });
  } catch (error) {
    console.error('Loi xoa thiet bi:', error);
    res.status(409).json({
      success: false,
      message: 'Khong the xoa thiet bi',
    });
  }
});

export default router;
