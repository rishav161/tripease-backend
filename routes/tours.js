import express from "express";
import { 
  createTour, 
  deleteTour, 
  getAllTour, 
  getFeaturedTour, 
  getSingleTour, 
  getTourBySearch, 
  getTourCount, 
  updateTour 
} from "../controllers/tourController.js";
import { verifyAdmin } from "../middleware/verifyToken.js";

const router = express.Router();

// Create new tour (admin only)
router.post("/", verifyAdmin, createTour);
router.put("/:id", verifyAdmin, updateTour);
router.delete("/:id", verifyAdmin, deleteTour);

// Public routes
router.get("/search/getTourBySearch", getTourBySearch);
router.get("/search/getFeaturedTours", getFeaturedTour);
router.get("/search/getTourCount", getTourCount);
router.get("/:id", getSingleTour);
router.get("/", getAllTour);






export default router;
