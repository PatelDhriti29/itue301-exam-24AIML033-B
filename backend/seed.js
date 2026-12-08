require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedData = async () => {
  try {
    await connectDB();

    const hubsToSeed = [
      {
        name: 'Ahmedabad Central Hub',
        city: 'Ahmedabad',
        pincode: '380001',
        isOperational: true,
      },
      {
        name: 'Vadodara Express Hub',
        city: 'Vadodara',
        pincode: '390001',
        isOperational: true,
      },
      {
        name: 'Surat South Hub',
        city: 'Surat',
        pincode: '395003',
        isOperational: false, // Non-operational hub as required by Task 4
      },
      {
        name: 'Rajkot West Hub',
        city: 'Rajkot',
        pincode: '360001',
        isOperational: true,
      },
    ];

    for (const hubData of hubsToSeed) {
      await Hub.findOneAndUpdate(
        { name: hubData.name },
        hubData,
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Seeded ${hubsToSeed.length} hubs (including 1 non-operational hub).`);

    // Seed sample customer and delivery agent accounts for testing/viva
    const samplePassword = await bcrypt.hash('Pass@123', 10);

    await Customer.findOneAndUpdate(
      { email: 'dhriti@swiftparcel.in' },
      {
        name: 'Dhriti Patel',
        email: 'dhriti@swiftparcel.in',
        password: samplePassword,
        phone: '9876543210',
        role: 'customer',
      },
      { upsert: true, new: true, runValidators: true }
    );

    await Customer.findOneAndUpdate(
      { email: 'agent@swiftparcel.in' },
      {
        name: 'Rohan Agent',
        email: 'agent@swiftparcel.in',
        password: samplePassword,
        phone: '9876500001',
        role: 'agent',
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('Seeded sample accounts: dhriti@swiftparcel.in (customer) & agent@swiftparcel.in (agent).');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedData();
