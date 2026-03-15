// controllers/authControllers.js

const bcrypt = require('bcrypt');
const db = require('../config/db'); // MySQL connection
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// ----------------------
// Nodemailer transporter
// ----------------------
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

transporter.verify((err, success) => {
    if (err) console.error('Nodemailer verification failed:', err);
    else console.log('Nodemailer ready ✅');
});

// ----------------------
// Helper: Generate OTP
// ----------------------
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// ----------------------
// CONTACT FORM
// ----------------------
const contactForm = (req, res) => {
    const { name, email, message } = req.body;
    if (!name || !email || !message)
        return res.status(400).json({ message: 'All fields required' });

    const sql = 'INSERT INTO contact_info (name, email, message, created_at) VALUES (?, ?, ?, NOW())';
    db.query(sql, [name, email, message], (err) => {
        if (err) {
            console.error('Database insert error:', err);
            return res.status(500).json({ message: 'Failed to save message' });
        }
        res.status(200).json({ message: 'Message saved successfully!' });
    });
};

// ----------------------
// REGISTER USER
// ----------------------
const registerUser = (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
        return res.status(400).json({ message: 'All fields required' });

    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err) return res.status(500).json({ message: err.message });
        if (results.length > 0) return res.status(400).json({ message: 'Email already registered' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        db.query(
            'INSERT INTO otps (email, otp, expires_at, temp_name, temp_password) VALUES (?, ?, ?, ?, ?)',
            [email, otp, expiresAt, name, hashedPassword],
            async (errOtp) => {
                if (errOtp) return res.status(500).json({ message: errOtp.message });

                try {
                    await transporter.sendMail({
                        from: `"BrewGram" <${process.env.EMAIL_USER}>`,
                        to: email,
                        subject: 'Your BrewGram OTP Code',
                        html: `<p>Your OTP code is <b>${otp}</b>. Expires in 5 minutes.</p>`,
                    });
                    res.status(200).json({ message: 'OTP sent. Verify to complete registration.' });
                } catch (e) {
                    return res.status(500).json({ message: 'Failed to send OTP email' });
                }
            }
        );
    });
};

// ----------------------
// VERIFY OTP
// ----------------------
const verifyOTP = (req, res) => {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP required' });

    db.query('SELECT * FROM otps WHERE email = ? ORDER BY id DESC LIMIT 1', [email], (err, results) => {
        if (err) return res.status(500).json({ message: err.message });
        if (results.length === 0) return res.status(400).json({ message: 'OTP not found' });

        const record = results[0];
        const now = new Date();

        if (record.verified) return res.status(400).json({ message: 'OTP already used' });
        if (now > record.expires_at) return res.status(400).json({ message: 'OTP expired' });
        if (record.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

        db.query('UPDATE otps SET verified = 1 WHERE id = ?', [record.id], (errUpdate) => {
            if (errUpdate) return res.status(500).json({ message: errUpdate.message });

            db.query(
                'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
                [record.temp_name, email, record.temp_password],
                (errInsert) => {
                    if (errInsert) return res.status(500).json({ message: errInsert.message });
                    res.status(201).json({ message: 'Account created successfully' });
                }
            );
        });
    });
};

// ----------------------
// RESEND OTP
// ----------------------
const resendOTP = async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email required' });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    db.query('INSERT INTO otps (email, otp, expires_at) VALUES (?, ?, ?)', [email, otp, expiresAt], async (err) => {
        if (err) return res.status(500).json({ message: err.message });

        try {
            await transporter.sendMail({
                from: `"BrewGram" <${process.env.EMAIL_USER}>`,
                to: email,
                subject: 'Your BrewGram OTP Code',
                html: `<p>Your OTP code is <b>${otp}</b>. Expires in 5 minutes.</p>`,
            });
            res.status(200).json({ message: 'OTP resent successfully' });
        } catch (e) {
            return res.status(500).json({ message: 'Failed to send OTP email' });
        }
    });
};

// ----------------------
// LOGIN USER
// ----------------------
const loginUser = (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err) return res.status(500).json({ message: err.message });
        if (results.length === 0) return res.status(400).json({ message: 'User not found' });

        const user = results[0];

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(400).json({ message: 'Incorrect password' });

        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.status(200).json({ message: 'Login successful', token, userId: user.id });
    });
};

// ----------------------
// FORGOT PASSWORD FLOW
// ----------------------
const forgotPassword = async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email required' });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    db.query(
        'INSERT INTO otps (email, otp, expires_at) VALUES (?, ?, ?)',
        [email, otp, expiresAt],
        async (err) => {
            if (err) return res.status(500).json({ message: err.message });

            try {
                await transporter.sendMail({
                    from: `"BrewGram" <${process.env.EMAIL_USER}>`,
                    to: email,
                    subject: 'Reset Password OTP',
                    html: `<p>Your OTP for password reset is <b>${otp}</b>. Expires in 5 minutes.</p>`,
                });
                res.status(200).json({ message: 'OTP sent to your email' });
            } catch (e) {
                return res.status(500).json({ message: 'Failed to send OTP email' });
            }
        }
    );
};

const verifyResetOTP = (req, res) => {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP required' });

    db.query('SELECT * FROM otps WHERE email = ? ORDER BY id DESC LIMIT 1', [email], (err, results) => {
        if (err) return res.status(500).json({ message: err.message });
        if (results.length === 0) return res.status(400).json({ message: 'OTP not found' });

        const record = results[0];
        const now = new Date();

        if (record.verified) return res.status(400).json({ message: 'OTP already used' });
        if (now > record.expires_at) return res.status(400).json({ message: 'OTP expired' });
        if (record.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

        // mark OTP as verified
        db.query('UPDATE otps SET verified = 1 WHERE id = ?', [record.id], (errUpdate) => {
            if (errUpdate) return res.status(500).json({ message: errUpdate.message });
            res.status(200).json({ message: 'OTP verified' });
        });
    });
};

const resetPassword = async (req, res) => {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ message: 'Email and new password required' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    db.query('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email], (err) => {
        if (err) return res.status(500).json({ message: err.message });
        res.status(200).json({ message: 'Password reset successfully' });
    });
};

// ----------------------
// Export all functions
// ----------------------
module.exports = {
    registerUser,
    verifyOTP,
    resendOTP,
    loginUser,
    contactForm,
    forgotPassword,
    verifyResetOTP,
    resetPassword
};