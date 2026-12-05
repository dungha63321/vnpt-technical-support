
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDatabase, sql } from '../config/database';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

function mapUser(row: any) {
  return {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    email: row.email || '',
    password: '',
    role: row.role,
    status: row.status,
    createdAt: row.createdAt,
    linkedEntityId: row.linkedEntityId || undefined,
    avatarUrl: row.avatarUrl || undefined,
  };
}

// Lấy danh sách tài khoản
router.get('/', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const pool = await connectDatabase();
    const result = await pool.request().query(`
      SELECT Id AS id, Username AS username, FullName AS fullName,
        Email AS email, Role AS role, Status AS status,
        CONVERT(varchar(10), CreatedAt, 23) AS createdAt,
        LinkedEntityId AS linkedEntityId, AvatarUrl AS avatarUrl
      FROM Users ORDER BY CreatedAt DESC
    `);

    res.json({ success: true, data: result.recordset.map(mapUser) });
  } catch (error) {
    console.error('Loi lay tai khoan:', error);
    res.status(500).json({ success: false, message: 'Khong the lay tai khoan' });
  }
});

// Đăng nhập
router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      res.status(400).json({ success: false, message: 'Vui long nhap day du thong tin' });
      return;
    }

    const pool = await connectDatabase();
    const result = await pool.request()
      .input('identifier', sql.NVarChar(200), identifier)
      .query(`
        SELECT Id AS id, Username AS username, FullName AS fullName,
          Email AS email, Password AS passwordHash, Role AS role,
          Status AS status, CONVERT(varchar(10), CreatedAt, 23) AS createdAt,
          LinkedEntityId AS linkedEntityId, AvatarUrl AS avatarUrl
        FROM Users
        WHERE LOWER(Username) = LOWER(@identifier)
           OR LOWER(Email) = LOWER(@identifier)
      `);

    if (result.recordset.length === 0) {
      res.status(401).json({
        success: false,
        message: 'Ten dang nhap/Email hoac mat khau khong chinh xac.',
      });
      return;
    }

    const user = result.recordset[0];

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({
        success: false,
        message: 'Ten dang nhap/Email hoac mat khau khong chinh xac.',
      });
      return;
    }

    if (user.status === 'Đã khóa') {
      res.status(403).json({
        success: false,
        message: 'Tai khoan nay dang bi tam khoa. Vui long lien he Quan tri vien VNPT Kien An.',
      });
      return;
    }

      const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error('Chua cau hinh JWT_SECRET trong file .env');
    }

    const token = jwt.sign(
  {
    id: user.id,
    username: user.username,
    role: user.role,
    linkedEntityId: user.linkedEntityId || null,
  },
  secret,
  { expiresIn: '1d' }
);

    res.json({
      success: true,
      data: mapUser(user),
      token,
    });
  } catch (error) {
    console.error('Loi dang nhap:', error);
    res.status(500).json({ success: false, message: 'Khong the dang nhap' });
  }
});

// Đăng ký tài khoản khách hàng
router.post('/register', async (req, res) => {
    let transaction: sql.Transaction | undefined;

  try {
    const { fullName, phone, email, username, password, address } = req.body;

    if (
      !fullName?.trim() ||
      !phone?.trim() ||
      !email?.trim() ||
      !username?.trim() ||
      !password ||
      !address?.trim()
    ) {
      res.status(400).json({
        success: false,
        message: 'Vui long nhap day du thong tin',
      });
      return;
    }

        const pool = await connectDatabase();

    transaction = new sql.Transaction(pool);
    await transaction.begin();

    // Kiểm tra username và email đã tồn tại
    const duplicate = await transaction.request()
      .input('username', sql.NVarChar(100), username.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .query(`
        SELECT TOP 1 Id FROM Users
        WHERE LOWER(Username) = LOWER(@username)
           OR LOWER(Email) = LOWER(@email)

        UNION

        SELECT TOP 1 Id FROM Customers
        WHERE LOWER(Email) = LOWER(@email)
      `);

    if (duplicate.recordset.length > 0) {
      await transaction.rollback();

      res.status(409).json({
        success: false,
        message: 'Ten dang nhap hoac email da ton tai',
      });
      return;
    }

    const customerId = `cust-${Date.now()}`;
    const accountId = `acc-cust-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);

    // Tạo mã khách hàng tiếp theo
    const codeResult = await transaction.request().query(`
      SELECT ISNULL(MAX(TRY_CONVERT(INT, RIGHT(Code, 3))), 0) + 1 AS nextNumber
      FROM Customers
      WHERE Code LIKE 'KH-KA%'
    `);

    const nextNumber = String(codeResult.recordset[0].nextNumber).padStart(3, '0');
    const customerCode = `KH-KA${nextNumber}`;

    // Thêm khách hàng
    await transaction.request()
      .input('id', sql.NVarChar(50), customerId)
      .input('code', sql.NVarChar(50), customerCode)
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('phone', sql.NVarChar(50), phone.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .input('address', sql.NVarChar(500), address.trim())
      .query(`
        INSERT INTO Customers
          (Id, Code, FullName, Phone, Email, Address,
           ServicePackage, ServiceStatus, RegisteredAt)
        VALUES
          (@id, @code, @fullName, @phone, @email, @address,
           N'Gói tiêu chuẩn (Đăng ký trực tuyến)',
           N'Đang hoạt động', GETDATE())
      `);

    // Tạo tài khoản khách hàng
    await transaction.request()
      .input('id', sql.NVarChar(50), accountId)
      .input('username', sql.NVarChar(100), username.trim())
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .input('password', sql.NVarChar(255), passwordHash)
      .input('linkedEntityId', sql.NVarChar(50), customerId)
      .query(`
        INSERT INTO Users
          (Id, Username, FullName, Email, Password, Role,
           Status, CreatedAt, LinkedEntityId)
        VALUES
          (@id, @username, @fullName, @email, @password,
           'customer', N'Hoạt động', GETDATE(), @linkedEntityId)
      `);

    await transaction.commit();

    res.status(201).json({
      success: true,
      data: {
        customer: {
          id: customerId,
          code: customerCode,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          servicePackage: 'Gói tiêu chuẩn (Đăng ký trực tuyến)',
          serviceStatus: 'Đang hoạt động',
          registeredAt: new Date().toISOString().slice(0, 10),
        },
        account: {
          id: accountId,
          username: username.trim(),
          fullName: fullName.trim(),
          email: email.trim(),
          password: '',
          role: 'customer',
          status: 'Hoạt động',
          createdAt: new Date().toISOString().slice(0, 10),
          linkedEntityId: customerId,
        },
      },
    });
  
    } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch {
        // Giao dịch có thể đã được rollback
      }
    }

    console.error('Loi dang ky khach hang:', error);

    res.status(500).json({
      success: false,
      message: 'Khong the dang ky tai khoan',
    });
  }
});


// Thêm tài khoản
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { username, fullName, email, password, role, status, linkedEntityId, avatarUrl } = req.body;

    if (!username?.trim() || !fullName?.trim() || !email?.trim() || !password) {
      res.status(400).json({ success: false, message: 'Vui long nhap day du thong tin' });
      return;
    }

    const pool = await connectDatabase();
    const duplicate = await pool.request()
      .input('username', sql.NVarChar(100), username.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .query(`
        SELECT TOP 1 Id FROM Users
        WHERE LOWER(Username) = LOWER(@username)
           OR LOWER(Email) = LOWER(@email)
      `);

    if (duplicate.recordset.length) {
      res.status(409).json({ success: false, message: 'Ten dang nhap hoac email da ton tai' });
      return;
    }

    const id = `acc-${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);

    await pool.request()
      .input('id', sql.NVarChar(50), id)
      .input('username', sql.NVarChar(100), username.trim())
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .input('password', sql.NVarChar(255), passwordHash)
      .input('role', sql.NVarChar(30), role || 'technician')
      .input('status', sql.NVarChar(30), status || 'Hoạt động')
      .input('linkedEntityId', sql.NVarChar(50), linkedEntityId || null)
      .input('avatarUrl', sql.NVarChar(500), avatarUrl || null)
      .query(`
        INSERT INTO Users
          (Id, Username, FullName, Email, Password, Role, Status, CreatedAt, LinkedEntityId, AvatarUrl)
        VALUES
          (@id, @username, @fullName, @email, @password, @role, @status, GETDATE(), @linkedEntityId, @avatarUrl)
      `);

    res.status(201).json({
      success: true,
      data: {
        id, username: username.trim(), fullName: fullName.trim(),
        email: email.trim(), password: '', role: role || 'technician',
        status: status || 'Hoạt động',
        createdAt: new Date().toISOString().slice(0, 10),
        linkedEntityId, avatarUrl,
      },
    });
  } catch (error) {
    console.error('Loi them tai khoan:', error);
    res.status(500).json({ success: false, message: 'Khong the tao tai khoan' });
  }
});

// Cập nhật tài khoản
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { username, fullName, email, password, role, status, linkedEntityId, avatarUrl } = req.body;

    if (!username?.trim() || !fullName?.trim() || !email?.trim()) {
      res.status(400).json({ success: false, message: 'Vui long nhap day du thong tin' });
      return;
    }

    const pool = await connectDatabase();
    const duplicate = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .input('username', sql.NVarChar(100), username.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .query(`
        SELECT TOP 1 Id FROM Users
        WHERE Id <> @id AND
          (LOWER(Username) = LOWER(@username) OR LOWER(Email) = LOWER(@email))
      `);

    if (duplicate.recordset.length) {
      res.status(409).json({ success: false, message: 'Ten dang nhap hoac email da ton tai' });
      return;
    }

    const request = pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .input('username', sql.NVarChar(100), username.trim())
      .input('fullName', sql.NVarChar(200), fullName.trim())
      .input('email', sql.NVarChar(200), email.trim())
      .input('role', sql.NVarChar(30), role || 'technician')
      .input('status', sql.NVarChar(30), status || 'Hoạt động')
      .input('linkedEntityId', sql.NVarChar(50), linkedEntityId || null)
      .input('avatarUrl', sql.NVarChar(500), avatarUrl || null);

    let passwordSql = '';
    if (password?.trim()) {
      request.input('password', sql.NVarChar(255), await bcrypt.hash(password, 10));
      passwordSql = ', Password = @password';
    }

    const result = await request.query(`
      UPDATE Users SET
        Username = @username, FullName = @fullName, Email = @email,
        Role = @role, Status = @status, LinkedEntityId = @linkedEntityId,
        AvatarUrl = @avatarUrl ${passwordSql}
      WHERE Id = @id;

      SELECT Id AS id, Username AS username, FullName AS fullName,
        Email AS email, Role AS role, Status AS status,
        CONVERT(varchar(10), CreatedAt, 23) AS createdAt,
        LinkedEntityId AS linkedEntityId, AvatarUrl AS avatarUrl
      FROM Users WHERE Id = @id;
    `);

    if (!result.recordset.length) {
      res.status(404).json({ success: false, message: 'Khong tim thay tai khoan' });
      return;
    }

    res.json({ success: true, data: mapUser(result.recordset[0]) });
  } catch (error) {
    console.error('Loi cap nhat tai khoan:', error);
    res.status(500).json({ success: false, message: 'Khong the cap nhat tai khoan' });
  }
});

// Xóa tài khoản
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const pool = await connectDatabase();
    const result = await pool.request()
      .input('id', sql.NVarChar(50), req.params.id)
      .query(`
        DELETE FROM Users WHERE Id = @id;
        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (result.recordset[0].affectedRows === 0) {
      res.status(404).json({ success: false, message: 'Khong tim thay tai khoan' });
      return;
    }

    res.json({ success: true, message: 'Da xoa tai khoan' });
  } catch (error) {
    console.error('Loi xoa tai khoan:', error);
    res.status(500).json({ success: false, message: 'Khong the xoa tai khoan' });
  }
});

export default router;
