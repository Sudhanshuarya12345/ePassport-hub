import express from "express";
import { blockUser, unblockUser, changeRole, getUsers, getUser, getAuditLogs, deleteUser } from "../controllers/adminController.js";
import { requireSuperAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireSuperAdmin);

router.get("/users", getUsers);
router.get("/users/:id", getUser);
router.post("/users/:id/block", blockUser);
router.post("/users/:id/unblock", unblockUser);
router.post("/users/:id/role", changeRole);
router.delete("/users/:id", deleteUser);
router.get("/audit-logs", getAuditLogs);

export default router;
