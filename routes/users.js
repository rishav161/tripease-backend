import express from 'express'
import {
  updateUser,
  deleteUser,
  getSingleUser,
  getAllUsers,
} from "../controllers/userController.js";
import { verifyAdmin, verifyUser } from "../middleware/verifyToken.js";

const router = express.Router();

// Update and delete user (user themselves or admin)
router.put("/:id", verifyUser, updateUser);
router.delete("/:id", verifyUser, deleteUser);

// Get single user (user themselves or admin)
router.get("/:id", verifyUser, getSingleUser);

// Get all users (admin only)
router.get("/", verifyAdmin, getAllUsers);

export default router