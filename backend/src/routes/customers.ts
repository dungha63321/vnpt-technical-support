
import { Router } from 'express';
import { connectDatabase, sql } from '../config/database';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

// Lấy danh sách khách hàng
router.get('/', authenticateToken, authorizeRoles('admin', 'technician'), async (_req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request().query(`
      SELECT
        Id AS id,
        Code AS code,
        FullName AS fullName,
        Phone AS phone,
        Email AS email,
        Address AS address,
        ServicePackage AS servicePackage,
        ServiceStatus AS serviceStatus,
        CONVERT(varchar(10), RegisteredAt, 23) AS registeredAt
      FROM Customers
      ORDER BY RegisteredAt DESC
    `);

    res.json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    console.error('Loi lay danh sach khach hang:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the lay danh sach khach hang',
    });
  }
});

// Thêm khách hàng
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const {
      fullName,
      phone,
      email,
      address,
      servicePackage,
      serviceStatus,
    } = req.body;

    if (!fullName?.trim() || !phone?.trim() || !address?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap ho ten, so dien thoai va dia chi',
      });
      return;
    }

    const pool = await connectDatabase();

    const codeResult = await pool.request().query(`
      SELECT ISNULL(MAX(TRY_CONVERT(INT, RIGHT(Code, 3))), 0) + 1 AS nextNumber
      FROM Customers
      WHERE Code LIKE 'KH-KA%'
    `);

    const nextNumber = String(codeResult.recordset[0].nextNumber).padStart(3, '0');
    const id = `cust-${Date.now()}`;
    const code = `KH-KA${nextNumber}`;

    const result = await pool.request()
      .input('id', sql.NVarChar(50), id)
      .input('code', sql.NVarChar(50), code)
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('phone', sql.NVarChar(20), phone.trim())
      .input('email', sql.NVarChar(200), email?.trim() || '')
      .input('address', sql.NVarChar(500), address.trim())
      .input('servicePackage', sql.NVarChar(100), servicePackage || '')
      .input('serviceStatus', sql.NVarChar(50), serviceStatus || 'Đang hoạt động')
      .query(`
        INSERT INTO Customers
          (Id, Code, FullName, Phone, Email, Address,
           ServicePackage, ServiceStatus, RegisteredAt)
        VALUES
          (@id, @code, @fullName, @phone, @email, @address,
           @servicePackage, @serviceStatus, GETDATE());

        SELECT
          Id AS id,
          Code AS code,
          FullName AS fullName,
          Phone AS phone,
          Email AS email,
          Address AS address,
          ServicePackage AS servicePackage,
          ServiceStatus AS serviceStatus,
          CONVERT(varchar(10), RegisteredAt, 23) AS registeredAt
        FROM Customers
        WHERE Id = @id;
      `);

    res.status(201).json({
      success: true,
      data: result.recordset[0],
    });
  } catch (error) {
    console.error('Loi them khach hang:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the them khach hang',
    });
  }
});

// Cập nhật khách hàng
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { fullName, phone, email, address, servicePackage, serviceStatus } = req.body;

    if (!fullName?.trim() || !phone?.trim() || !address?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap ho ten, so dien thoai va dia chi',
      });
      return;
    }

    const pool = await connectDatabase();

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('phone', sql.NVarChar(20), phone.trim())
      .input('email', sql.NVarChar(200), email?.trim() || '')
      .input('address', sql.NVarChar(500), address.trim())
      .input('servicePackage', sql.NVarChar(100), servicePackage || '')
      .input('serviceStatus', sql.NVarChar(50), serviceStatus || 'Đang hoạt động')
      .query(`
        UPDATE Customers
        SET FullName = @fullName,
            Phone = @phone,
            Email = @email,
            Address = @address,
            ServicePackage = @servicePackage,
            ServiceStatus = @serviceStatus
        WHERE Id = @id;

        SELECT
          Id AS id,
          Code AS code,
          FullName AS fullName,
          Phone AS phone,
          Email AS email,
          Address AS address,
          ServicePackage AS servicePackage,
          ServiceStatus AS serviceStatus,
          CONVERT(varchar(10), RegisteredAt, 23) AS registeredAt
        FROM Customers
        WHERE Id = @id;
      `);

    if (result.recordset.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay khach hang',
      });
      return;
    }

    res.json({
      success: true,
      data: result.recordset[0],
    });
  } catch (error) {
    console.error('Loi cap nhat khach hang:', error);
    res.status(500).json({
      success: false,
      message: 'Khong the cap nhat khach hang',
    });
  }
});

// Xóa khách hàng
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const pool = await connectDatabase();

    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .query(`
        DELETE FROM Customers
        WHERE Id = @id;

        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (result.recordset[0].affectedRows === 0) {
      res.status(404).json({
        success: false,
        message: 'Khong tim thay khach hang',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Da xoa khach hang',
    });
  } catch (error) {
    console.error('Loi xoa khach hang:', error);
    res.status(409).json({
      success: false,
      message: 'Khong the xoa khach hang. Co the khach hang dang co yeu cau ho tro lien quan.',
    });
  }
});

export default router;
