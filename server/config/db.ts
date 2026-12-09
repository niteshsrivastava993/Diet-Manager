import mongoose from 'mongoose';

let isConnected = false;
let isConnecting = false;
let memoryServer: any = null;

export async function connectDB(): Promise<boolean> {
  // If already connected, reuse connection
  if (isConnected && mongoose.connection.readyState === 1) {
    return true;
  }

  if (isConnecting) {
    console.log('⏳ MongoDB connection already in progress...');
    return false;
  }

  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/diet_manager';

  // Attach lifecycle event listeners once
  if (mongoose.connection.listenerCount('connected') === 0) {
    mongoose.connection.on('connected', () => {
      isConnected = true;
      console.log('✅ [MongoDB] Connection established to:', mongoose.connection.name);
    });

    mongoose.connection.on('error', (err) => {
      isConnected = false;
      console.error('❌ [MongoDB] Runtime connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      isConnected = false;
      console.warn('⚠️ [MongoDB] Disconnected from server. Waiting for reconnection...');
    });

    mongoose.connection.on('reconnected', () => {
      isConnected = true;
      console.log('🔄 [MongoDB] Successfully reconnected to database.');
    });
  }

  try {
    isConnecting = true;
    mongoose.set('strictQuery', false);

    console.log(`🔌 Attempting MongoDB connection to: ${mongoURI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);

    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 2000, // Fast timeout if local daemon isn't running
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    isConnecting = false;
    console.log(`✅ [MongoDB] Connected successfully to host "${conn.connection.host}" | DB: "${conn.connection.name}"`);
    console.log(`📂 Compatible with MongoDB Compass (Connection string: mongodb://127.0.0.1:27017, Database: ${conn.connection.name})`);
    return true;
  } catch (error) {
    const msg = (error as Error).message;
    console.warn(`⚠️ [MongoDB] External/local connection attempt to port 27017 failed: ${msg}`);

    // Seamless fallback to embedded MongoDB engine for diet_manager
    try {
      console.log('🔄 Initializing embedded MongoDB engine for "diet_manager"...');
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      if (!memoryServer) {
        memoryServer = await MongoMemoryServer.create({
          instance: { dbName: 'diet_manager' },
        });
      }
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri, {
        dbName: 'diet_manager',
      });
      isConnected = true;
      isConnecting = false;
      console.log(`✅ [MongoDB] Connected successfully to database: "${conn.connection.name}"`);
      return true;
    } catch (memError) {
      console.warn('Could not launch embedded MongoDB engine, using standalone fallback:', memError);
    }

    isConnected = false;
    isConnecting = false;
    console.warn('💡 Tip for VS Code / Local Development:');
    console.warn('   1. Ensure your local MongoDB service is started:');
    console.warn('      - macOS: "brew services start mongodb-community"');
    console.warn('      - Linux: "sudo systemctl start mongod"');
    console.warn('      - Windows: Start "MongoDB Server" in Services or run "mongod"');
    console.warn('   2. Verify connection in MongoDB Compass using: mongodb://127.0.0.1:27017');
    console.warn('   3. Database name: "diet_manager"');
    console.warn('ℹ️ Falling back to standalone embedded storage for seamless execution in restricted environments.');
    return false;
  }
}

export function isMongoDBConnected(): boolean {
  return isConnected && mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): { status: string; host?: string; dbName?: string; readyState: number } {
  const readyState = mongoose.connection.readyState;
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const statusStr = isMongoDBConnected() ? 'connected' : (states[readyState] || 'offline_fallback');

  return {
    status: statusStr,
    host: isMongoDBConnected() ? mongoose.connection.host : undefined,
    dbName: isMongoDBConnected() ? mongoose.connection.name : 'diet_manager (standalone)',
    readyState,
  };
}

export async function closeDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
    console.log('🔌 [MongoDB] Connection closed gracefully.');
  }
  if (memoryServer) {
    try {
      await memoryServer.stop();
      memoryServer = null;
      console.log('🛑 [MongoDB] Embedded server stopped.');
    } catch {
      // ignore
    }
  }
}
