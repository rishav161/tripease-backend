import User from "../models/User.js";
import OTP from "../models/OTP.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import sendEmail from "../utils/sendEmail.js";

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const register = async (req, res) => {
  try {
    const { email, username, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: "User already exists with this email" 
      });
    }

    // Generate OTP
    const otp = generateOTP();

    // Delete old OTPs for this email
    await OTP.deleteMany({ email });

    // Save OTP
    await OTP.create({ email, otp });

    // Send OTP via email
    const emailResult = await sendEmail(
      email,
      "Verify Your Email - Tour Booking",
      `Your OTP for registration is: ${otp}\n\nThis OTP will expire in 10 minutes.\n\nIf you didn't request this, please ignore this email.`
    );

    if (!emailResult.success) {
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP email",
      });
    }

    // Store user data temporarily (we'll create user after OTP verification)
    res.status(200).json({ 
      success: true, 
      message: "OTP sent to your email",
      email,
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      message: "Failed to register. Try again",
      error: err.message 
    });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { email, otp, username, password } = req.body;

    // Find OTP
    const otpRecord = await OTP.findOne({ email, otp });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    // Check if OTP expired
    if (otpRecord.expiresAt < new Date()) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({
        success: false,
        message: "OTP has expired",
      });
    }

    // Hash password
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);

    // Create user
    const newUser = new User({
      username,
      email,
      password: hash,
      isVerified: true,
    });

    await newUser.save();

    // Delete OTP after successful verification
    await OTP.deleteOne({ _id: otpRecord._id });

    res.status(200).json({
      success: true,
      message: "Account created successfully. You can now login.",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to verify OTP",
      error: err.message,
    });
  }
};

export const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    // Generate new OTP
    const otp = generateOTP();

    // Delete old OTPs
    await OTP.deleteMany({ email });

    // Save new OTP
    await OTP.create({ email, otp });

    // Send OTP
    const emailResult = await sendEmail(
      email,
      "Verify Your Email - Tour Booking",
      `Your new OTP for registration is: ${otp}\n\nThis OTP will expire in 10 minutes.`
    );

    if (!emailResult.success) {
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP email",
      });
    }

    res.status(200).json({
      success: true,
      message: "New OTP sent to your email",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to resend OTP",
      error: err.message,
    });
  }
};

// User login
export const login = async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const user = await User.findOne({ email });
    
    // If user doesn't exist
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    // Check if email is verified
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email first",
      });
    }
    
    // Check password
    const checkCorrectPassword = await bcrypt.compare(password, user.password);

    // If password is incorrect
    if (!checkCorrectPassword) {
      return res.status(401).json({ 
        success: false, 
        message: "Incorrect email or password" 
      });
    }

    const { password: pwd, ...rest } = user._doc;

    // Create JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "15d" }
    );

    // Set token in cookie
    res
      .cookie("accessToken", token, {
        httpOnly: true,
        expires: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days
      })
      .status(200)
      .json({
        success: true,
        message: "Successfully logged in",
        token,
        data: { ...rest },
      });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      message: "Failed to login",
      error: err.message 
    });
  }
};
