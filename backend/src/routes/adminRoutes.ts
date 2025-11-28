import { Router } from "express";
import adminRouter from "./admin";

const router = Router();

// mount the admin router at the root of this router
router.use("/", adminRouter);

export default router;