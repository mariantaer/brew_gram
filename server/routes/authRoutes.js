// auth.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authControllers');

// Existing routes
router.post('/register', authController.registerUser);
router.post('/verify-otp', authController.verifyOTP);
router.post('/resend-otp', authController.resendOTP);
router.post('/login', authController.loginUser);
router.post('/contact', authController.contactForm);

// 🔹 ADD THESE ROUTES FOR FORGOT PASSWORD FLOW
router.post('/forgot-password', authController.forgotPassword);
router.post('/verify-reset-otp', authController.verifyResetOTP);
router.post('/reset-password', authController.resetPassword);

module.exports = router;