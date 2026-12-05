
import bcrypt from 'bcryptjs';
import { connectDatabase, sql } from './config/database';

const sampleAccounts = [
  {
    id: 'acc-admin-1',
    username: 'admin.kienan',
    fullName: 'Hà Quang Dũng',
    email: 'admin@vnptkienan.vn',
    role: 'admin',
    status: 'Hoạt động',
    createdAt: '2025-01-10',
    linkedEntityId: null,
    avatarUrl: null,
  },
  {
    id: 'acc-tech-1',
    username: 'hungnv.ktv',
    fullName: 'Nguyễn Văn Hùng',
    email: 'hungnv.ka@vnpt.vn',
    role: 'technician',
    status: 'Hoạt động',
    createdAt: '2025-02-14',
    linkedEntityId: 'tech-1',
    avatarUrl: '/src/assets/images/avatar_tech_1_1796028117014.jpg',
  },
  {
    id: 'acc-tech-2',
    username: 'thuypt.ktv',
    fullName: 'Phạm Thu Thủy',
    email: 'thuypt.ka@vnpt.vn',
    role: 'technician',
    status: 'Hoạt động',
    createdAt: '2025-02-20',
    linkedEntityId: 'tech-3',
    avatarUrl: '/src/assets/images/avatar_tech_3_1796028117882.jpg',
  },
  {
    id: 'acc-tech-3',
    username: 'ductm.ktv',
    fullName: 'Trần Minh Đức',
    email: 'ductm.ka@vnpt.vn',
    role: 'technician',
    status: 'Hoạt động',
    createdAt: '2025-03-05',
    linkedEntityId: 'tech-2',
    avatarUrl: '/src/assets/images/avatar_tech_2_1796028117883.jpg',
  },
  {
    id: 'acc-cust-1',
    username: 'lananh.kh',
    fullName: 'Nguyễn Thị Lan Anh',
    email: 'lananh.nguyen@gmail.com',
    role: 'customer',
    status: 'Hoạt động',
    createdAt: '2025-04-12',
    linkedEntityId: 'cust-1',
    avatarUrl: null,
  },
  {
    id: 'acc-cust-2',
    username: 'anphat.kh',
    fullName: 'Công ty TNHH Cơ khí An Phát',
    email: 'it@cokhianphat.vn',
    role: 'customer',
    status: 'Hoạt động',
    createdAt: '2025-05-08',
    linkedEntityId: 'cust-2',
    avatarUrl: null,
  },
  {
    id: 'acc-cust-3',
    username: 'khoalv.kh',
    fullName: 'Lương Văn Khoa',
    email: 'khoalv.1988@gmail.com',
    role: 'customer',
    status: 'Đã khóa',
    createdAt: '2025-06-19',
    linkedEntityId: 'cust-9',
    avatarUrl: null,
  },
];

async function seedUsers() {
  try {
    const pool = await connectDatabase();

    // Chỉ nạp dữ liệu khi bảng Users đang trống
    const countResult = await pool.request().query(`
      SELECT COUNT(*) AS total FROM Users
    `);

    if (countResult.recordset[0].total > 0) {
      console.log('Bang Users da co du lieu. Khong nap lai tai khoan mau.');
      return;
    }

    const passwordHash = await bcrypt.hash('123456', 10);

    for (const account of sampleAccounts) {
      await pool.request()
        .input('id', sql.NVarChar(50), account.id)
        .input('username', sql.NVarChar(100), account.username)
        .input('fullName', sql.NVarChar(200), account.fullName)
        .input('email', sql.NVarChar(200), account.email)
        .input('password', sql.NVarChar(255), passwordHash)
        .input('role', sql.NVarChar(30), account.role)
        .input('status', sql.NVarChar(30), account.status)
        .input('createdAt', sql.DateTime2, new Date(account.createdAt))
        .input('linkedEntityId', sql.NVarChar(50), account.linkedEntityId)
        .input('avatarUrl', sql.NVarChar(500), account.avatarUrl)
        .query(`
          INSERT INTO Users
            (Id, Username, FullName, Email, Password, Role,
             Status, CreatedAt, LinkedEntityId, AvatarUrl)
          VALUES
            (@id, @username, @fullName, @email, @password, @role,
             @status, @createdAt, @linkedEntityId, @avatarUrl)
        `);
    }

    console.log(`Da nap thanh cong ${sampleAccounts.length} tai khoan mau.`);
    console.log('Mat khau chung: 123456');
  } catch (error) {
    console.error('Loi nap tai khoan mau:', error);
  } finally {
    process.exit();
  }
}

seedUsers();
