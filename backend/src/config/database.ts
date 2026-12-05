
import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const config: sql.config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: 'localhost',
  database: process.env.DB_DATABASE,
  port: 1433,

  options: {
    encrypt: false,
    trustServerCertificate: true,
  },

  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool: sql.ConnectionPool | null = null;

export async function connectDatabase(): Promise<sql.ConnectionPool> {
  try {
    if (pool?.connected) {
      return pool;
    }

    pool = await new sql.ConnectionPool(config).connect();

    console.log('Ket noi SQL Server thanh cong!');

    return pool;
  } catch (error) {
    console.error('Khong the ket noi SQL Server:', error);
    throw error;
  }
}

export { sql };
