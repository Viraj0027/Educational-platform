const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');

// Usage: npm run create-admin -- <email> <password>
const [email, password] = process.argv.slice(2);

async function createAdmin() {
    if (!email || !password || password.length < 8) {
        console.error('Usage: npm run create-admin -- <email> <password>  (password: at least 8 characters)');
        process.exitCode = 1;
        return;
    }

    try {
        // Connect to MongoDB
        await require('../utils/srvLookup')(process.env.MONGO_URI);
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Check if admin already exists
        const existingAdmin = await User.findOne({ role: 'admin' });
        if (existingAdmin) {
            console.log('Admin user already exists:', existingAdmin.email);
            return;
        }

        // Create admin user
        const adminUser = new User({
            email,
            password,
            role: 'admin',
            firstName: 'Admin',
            lastName: 'User',
            isActive: true,
            emailVerified: true
        });

        await adminUser.save();
        console.log('Admin user created successfully!');
        console.log('Email:', email);

    } catch (error) {
        console.error('Error creating admin user:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    }
}

createAdmin();





